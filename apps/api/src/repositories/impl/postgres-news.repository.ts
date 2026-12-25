import type { DrizzleDatabase } from '../../core/database/database.factory';
import type { NewsEdition } from '../../notification/domain/news-edition';

import { schema } from '@wishlist/api-drizzle';
import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { and, desc, eq, isNotNull, lt, max, notExists, sql } from 'drizzle-orm';

import { NotificationType } from '../../notification/domain/notification-type.enum';
import { type NewsRecipient, type NewsRepository } from '../../notification/domain/repository/news.repository';
import { notificationEnabled } from './notification-enabled.condition';

@Injectable()
export class PostgresNewsRepository implements NewsRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  findRecipients({ edition, limit }: { edition: NewsEdition; limit: number }): Promise<NewsRecipient[]> {
    const lastSeenAt = this.db
      .select({ value: max(schema.userSession.lastUsedAt) })
      .from(schema.userSession)
      .where(eq(schema.userSession.userId, schema.user.id));

    return this.db
      .select({ userId: schema.user.id, email: schema.user.email })
      .from(schema.user)
      .where(this.isWaitingFor(edition))
      .orderBy(sql`(${lastSeenAt}) desc nulls last`, desc(schema.user.createdAt))
      .limit(limit);
  }

  async countRecipients(edition: NewsEdition): Promise<{ received: number; remaining: number }> {
    const [received, remaining] = await Promise.all([
      this.db.$count(schema.newsReceipt, eq(schema.newsReceipt.edition, edition.id)),
      this.db.$count(schema.user, this.isWaitingFor(edition)),
    ]);
    return { received, remaining };
  }

  async claim({ userId, edition }: { userId: UserId; edition: NewsEdition }): Promise<boolean> {
    const inserted = await this.db
      .insert(schema.newsReceipt)
      .values({ userId, edition: edition.id })
      .onConflictDoNothing()
      .returning({ userId: schema.newsReceipt.userId });

    return inserted.length > 0;
  }

  async release({ userId, edition }: { userId: UserId; edition: NewsEdition }): Promise<void> {
    await this.db
      .delete(schema.newsReceipt)
      .where(and(eq(schema.newsReceipt.userId, userId), eq(schema.newsReceipt.edition, edition.id)));
  }

  private isWaitingFor(edition: NewsEdition) {
    return and(
      eq(schema.user.isEnabled, true),
      isNotNull(schema.user.emailVerifiedAt),
      lt(schema.user.createdAt, edition.releasedAt),
      notificationEnabled(this.db, schema.user.id, NotificationType.NEWS),
      notExists(
        this.db
          .select({ userId: schema.newsReceipt.userId })
          .from(schema.newsReceipt)
          .where(and(eq(schema.newsReceipt.userId, schema.user.id), eq(schema.newsReceipt.edition, edition.id))),
      ),
    );
  }
}
