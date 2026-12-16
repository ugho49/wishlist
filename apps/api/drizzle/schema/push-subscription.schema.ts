import { foreignKey, index, pgTable, text, unique, varchar } from 'drizzle-orm/pg-core';

import { timestamps } from '../helpers';
import { pushSubscriptionId, userId } from '../ids';
import { user } from './user.schema';

/** A browser subscribed to the Web Push notifications of a user. The endpoint identifies the browser. */
export const pushSubscription = pgTable(
  'push_subscription',
  {
    id: pushSubscriptionId().primaryKey().notNull(),
    userId: userId('user_id').notNull(),
    endpoint: text().notNull(),
    p256dh: varchar({ length: 200 }).notNull(),
    auth: varchar({ length: 200 }).notNull(),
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
