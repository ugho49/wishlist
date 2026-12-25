import { foreignKey, pgTable, varchar } from 'drizzle-orm/pg-core';

import { timestamps, timestampWithTimezone } from '../helpers';
import { userId } from '../ids';
import { user } from './user.schema';

/** The last code sent to a new user, until they type it. */
export const userEmailVerification = pgTable(
  'user_email_verification',
  {
    userId: userId('user_id').primaryKey().notNull(),
    codeHash: varchar('code_hash', { length: 200 }).notNull(),
    expiredAt: timestampWithTimezone('expired_at').notNull(),
    ...timestamps,
  },
  table => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: 'user_email_verification_user_id_fkey',
    }).onDelete('cascade'),
  ],
);
