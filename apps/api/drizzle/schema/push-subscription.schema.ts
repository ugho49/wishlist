import { foreignKey, index, pgTable, text, unique, varchar } from 'drizzle-orm/pg-core';

import { UNKNOWN_SESSION_DEVICE } from '../../src/user/domain/user-session-device-type.enum';
import { timestamps } from '../helpers';
import { pushSubscriptionId, userId } from '../ids';
import { user } from './user.schema';
import { userSessionDeviceTypeEnum } from './user-session.schema';

/**
 * A browser subscribed to the Web Push notifications of a user. The endpoint identifies the browser;
 * the device columns are read from the user agent, like those of `user_session`.
 */
export const pushSubscription = pgTable(
  'push_subscription',
  {
    id: pushSubscriptionId().primaryKey().notNull(),
    userId: userId('user_id').notNull(),
    endpoint: text().notNull(),
    p256dh: varchar({ length: 200 }).notNull(),
    auth: varchar({ length: 200 }).notNull(),
    userAgent: varchar('user_agent', { length: 1000 }),
    browser: varchar({ length: 100 }).default(UNKNOWN_SESSION_DEVICE.browser).notNull(),
    browserVersion: varchar('browser_version', { length: 50 }),
    os: varchar({ length: 100 }).default(UNKNOWN_SESSION_DEVICE.os).notNull(),
    osVersion: varchar('os_version', { length: 50 }),
    deviceType: userSessionDeviceTypeEnum('device_type').default(UNKNOWN_SESSION_DEVICE.type).notNull(),
    vendor: varchar({ length: 100 }),
    model: varchar({ length: 100 }),
    label: varchar({ length: 200 }).default(UNKNOWN_SESSION_DEVICE.label).notNull(),
    ...timestamps,
  },
  table => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: 'push_subscription_user_id_fkey',
    }).onDelete('cascade'),
    unique('push_subscription_endpoint_key').on(table.endpoint),
    index('push_subscription_user_id_idx').on(table.userId),
  ],
);
