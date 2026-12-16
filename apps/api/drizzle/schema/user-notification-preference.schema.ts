import { foreignKey, pgEnum, pgTable, primaryKey } from 'drizzle-orm/pg-core';

import { NotificationChannel } from '../../src/notification/domain/notification-channel.enum';
import { NotificationType } from '../../src/notification/domain/notification-type.enum';
import { tsEnumToPgEnum } from '../enum';
import { timestamps } from '../helpers';
import { userId } from '../ids';
import { user } from './user.schema';

export const notificationTypeEnum = pgEnum('notification_type', tsEnumToPgEnum(NotificationType));

export const notificationChannelEnum = pgEnum('notification_channel', tsEnumToPgEnum(NotificationChannel));

/** The channel a user chose for a notification. No row: the default channel. */
export const userNotificationPreference = pgTable(
  'user_notification_preference',
  {
    userId: userId('user_id').notNull(),
    type: notificationTypeEnum().notNull(),
    channel: notificationChannelEnum().notNull(),
    ...timestamps,
  },
  table => [
    primaryKey({ columns: [table.userId, table.type] }),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: 'user_notification_preference_user_id_fkey',
    }).onDelete('cascade'),
  ],
);
