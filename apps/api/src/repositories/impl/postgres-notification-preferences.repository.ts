import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { inArray, sql } from 'drizzle-orm';

import { NotificationPreferences } from '../../notification/domain/model/notification-preferences.model';
import { type NotificationChannel } from '../../notification/domain/notification-channel.enum';
import { type NotificationType } from '../../notification/domain/notification-type.enum';
import { type NotificationPreferencesRepository } from '../../notification/domain/repository/notification-preferences.repository';

@Injectable()
export class PostgresNotificationPreferencesRepository implements NotificationPreferencesRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  async findByUserId(userId: UserId): Promise<NotificationPreferences> {
    const [preferences] = await this.findByUserIds([userId]);
    return preferences ?? NotificationPreferences.defaults(userId);
  }

  async findByUserIds(userIds: UserId[]): Promise<NotificationPreferences[]> {
    if (userIds.length === 0) return [];

    const rows = await this.db
      .select({
        userId: schema.userNotificationPreference.userId,
        type: schema.userNotificationPreference.type,
        channel: schema.userNotificationPreference.channel,
      })
      .from(schema.userNotificationPreference)
      .where(inArray(schema.userNotificationPreference.userId, userIds));

    const channelsByUser = new Map<UserId, Map<NotificationType, NotificationChannel>>();
    for (const row of rows) {
      const channels = channelsByUser.get(row.userId) ?? new Map<NotificationType, NotificationChannel>();
      channels.set(row.type, row.channel);
      channelsByUser.set(row.userId, channels);
    }

    return userIds.map(userId => new NotificationPreferences({ userId, channels: channelsByUser.get(userId) }));
  }

  async save(preferences: NotificationPreferences): Promise<void> {
    const rows = preferences.stored().map(({ type, channel }) => ({ userId: preferences.userId, type, channel }));
    if (rows.length === 0) return;

    await this.db
      .insert(schema.userNotificationPreference)
      .values(rows)
      .onConflictDoUpdate({
        target: [schema.userNotificationPreference.userId, schema.userNotificationPreference.type],
        set: { channel: sql`excluded.channel`, updatedAt: new Date() },
      });
  }
}
