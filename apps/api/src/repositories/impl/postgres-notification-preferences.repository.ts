import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { eq, sql } from 'drizzle-orm';

import { NotificationPreferences } from '../../notification/domain/model/notification-preferences.model';
import { type NotificationPreferencesRepository } from '../../notification/domain/repository/notification-preferences.repository';

@Injectable()
export class PostgresNotificationPreferencesRepository implements NotificationPreferencesRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  async findByUserId(userId: UserId): Promise<NotificationPreferences> {
    const rows = await this.db
      .select({ type: schema.userNotificationPreference.type, channel: schema.userNotificationPreference.channel })
      .from(schema.userNotificationPreference)
      .where(eq(schema.userNotificationPreference.userId, userId));

    return new NotificationPreferences({ userId, channels: new Map(rows.map(row => [row.type, row.channel])) });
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
