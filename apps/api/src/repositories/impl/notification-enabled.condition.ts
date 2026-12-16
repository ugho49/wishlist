import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { and, type Column, eq, notExists } from 'drizzle-orm';

import { NotificationChannel } from '../../notification/domain/notification-channel.enum';
import { type NotificationType } from '../../notification/domain/notification-type.enum';

/** SQL condition: the user did not turn this notification off (no row means the default channel). */
export function notificationEnabled(db: DrizzleDatabase, userIdColumn: Column, type: NotificationType) {
  return notExists(
    db
      .select({ userId: schema.userNotificationPreference.userId })
      .from(schema.userNotificationPreference)
      .where(
        and(
          eq(schema.userNotificationPreference.userId, userIdColumn),
          eq(schema.userNotificationPreference.type, type),
          eq(schema.userNotificationPreference.channel, NotificationChannel.NONE),
        ),
      ),
  );
}
