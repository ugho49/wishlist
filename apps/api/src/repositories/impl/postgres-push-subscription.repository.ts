import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type PushSubscriptionId, type UserId, uuid } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { and, arrayOverlaps, asc, eq, getTableColumns, inArray } from 'drizzle-orm';

import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { PushSubscription } from '../../notification/domain/model/push-subscription.model';
import { type PushSubscriptionRepository } from '../../notification/domain/repository/push-subscription.repository';
import { Authorities } from '../../user/domain/authorities.enum';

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

  async findByAdmins(): Promise<PushSubscription[]> {
    const rows = await this.db
      .select(getTableColumns(schema.pushSubscription))
      .from(schema.pushSubscription)
      .innerJoin(schema.user, eq(schema.user.id, schema.pushSubscription.userId))
      .where(
        and(
          eq(schema.user.isEnabled, true),
          arrayOverlaps(schema.user.authorities, [Authorities.ROLE_ADMIN, Authorities.ROLE_SUPERADMIN]),
        ),
      );
    return rows.map(row => PostgresPushSubscriptionRepository.toModel(row));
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
        ...PostgresPushSubscriptionRepository.toDeviceColumns(subscription),
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt,
      })
      .onConflictDoUpdate({
        target: schema.pushSubscription.id,
        set: {
          userId: subscription.userId,
          p256dh: subscription.p256dh,
          auth: subscription.auth,
          ...PostgresPushSubscriptionRepository.toDeviceColumns(subscription),
          updatedAt: subscription.updatedAt,
        },
      });
  }

  async delete(id: PushSubscriptionId): Promise<void> {
    await this.db.delete(schema.pushSubscription).where(eq(schema.pushSubscription.id, id));
  }

  async deleteByUserId(userId: UserId, tx?: DrizzleTransaction): Promise<void> {
    await (tx ?? this.db).delete(schema.pushSubscription).where(eq(schema.pushSubscription.userId, userId));
  }

  private static toModel(row: typeof schema.pushSubscription.$inferSelect): PushSubscription {
    return new PushSubscription({
      id: row.id,
      userId: row.userId,
      endpoint: row.endpoint,
      p256dh: row.p256dh,
      auth: row.auth,
      userAgent: row.userAgent ?? undefined,
      device: {
        browser: row.browser,
        browserVersion: row.browserVersion ?? undefined,
        os: row.os,
        osVersion: row.osVersion ?? undefined,
        type: row.deviceType,
        vendor: row.vendor ?? undefined,
        model: row.model ?? undefined,
        label: row.label,
      },
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private static toDeviceColumns(subscription: PushSubscription) {
    const { device } = subscription;
    return {
      userAgent: subscription.userAgent ?? null,
      browser: device.browser,
      browserVersion: device.browserVersion ?? null,
      os: device.os,
      osVersion: device.osVersion ?? null,
      deviceType: device.type,
      vendor: device.vendor ?? null,
      model: device.model ?? null,
      label: device.label,
    } satisfies Partial<typeof schema.pushSubscription.$inferInsert>;
  }
}
