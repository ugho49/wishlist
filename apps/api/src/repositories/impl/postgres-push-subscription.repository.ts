import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type PushSubscriptionId, type UserId, uuid } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { asc, count, eq, inArray } from 'drizzle-orm';

import { PushSubscription } from '../../notification/domain/model/push-subscription.model';
import { type PushSubscriptionRepository } from '../../notification/domain/repository/push-subscription.repository';

@Injectable()
export class PostgresPushSubscriptionRepository implements PushSubscriptionRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  newId(): PushSubscriptionId {
    return uuid() as PushSubscriptionId;
  }

  async findById(id: PushSubscriptionId): Promise<PushSubscription | undefined> {
    const [row] = await this.db.select().from(schema.pushSubscription).where(eq(schema.pushSubscription.id, id));
    return row ? PostgresPushSubscriptionRepository.toModel(row) : undefined;
  }

  async findByEndpoint(endpoint: string): Promise<PushSubscription | undefined> {
    const [row] = await this.db
      .select()
      .from(schema.pushSubscription)
      .where(eq(schema.pushSubscription.endpoint, endpoint));
    return row ? PostgresPushSubscriptionRepository.toModel(row) : undefined;
  }

  findByUserId(userId: UserId): Promise<PushSubscription[]> {
    return this.findByUserIds([userId]);
  }

  async findByUserIds(userIds: UserId[]): Promise<PushSubscription[]> {
    if (userIds.length === 0) return [];

    const rows = await this.db
      .select()
      .from(schema.pushSubscription)
      .where(inArray(schema.pushSubscription.userId, userIds))
      .orderBy(asc(schema.pushSubscription.createdAt));
    return rows.map(row => PostgresPushSubscriptionRepository.toModel(row));
  }

  async countByUserId(userId: UserId): Promise<number> {
    const [result] = await this.db
      .select({ value: count() })
      .from(schema.pushSubscription)
      .where(eq(schema.pushSubscription.userId, userId));
    return result?.value ?? 0;
  }

  async save(subscription: PushSubscription): Promise<void> {
    await this.db
      .insert(schema.pushSubscription)
      .values({
        id: subscription.id,
        userId: subscription.userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.p256dh,
        auth: subscription.auth,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt,
      })
      .onConflictDoUpdate({
        target: schema.pushSubscription.id,
        set: {
          userId: subscription.userId,
          p256dh: subscription.p256dh,
          auth: subscription.auth,
          updatedAt: subscription.updatedAt,
        },
      });
  }

  async delete(id: PushSubscriptionId): Promise<void> {
    await this.db.delete(schema.pushSubscription).where(eq(schema.pushSubscription.id, id));
  }

  private static toModel(row: typeof schema.pushSubscription.$inferSelect): PushSubscription {
    return new PushSubscription({
      id: row.id,
      userId: row.userId,
      endpoint: row.endpoint,
      p256dh: row.p256dh,
      auth: row.auth,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
