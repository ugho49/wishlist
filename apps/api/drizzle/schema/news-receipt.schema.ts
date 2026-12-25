import { foreignKey, pgTable, primaryKey, varchar } from 'drizzle-orm/pg-core';

import { timestampWithTimezone } from '../helpers';
import { userId } from '../ids';
import { user } from './user.schema';

/** Who already received an edition of the news: nobody gets the same one twice. */
export const newsReceipt = pgTable(
  'news_receipt',
  {
    userId: userId('user_id').notNull(),
    edition: varchar({ length: 50 }).notNull(),
    createdAt: timestampWithTimezone('created_at').defaultNow().notNull(),
  },
  table => [
    primaryKey({ columns: [table.userId, table.edition] }),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: 'news_receipt_user_id_fkey',
    }).onDelete('cascade'),
  ],
);
