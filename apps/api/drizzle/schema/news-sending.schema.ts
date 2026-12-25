import { pgTable, varchar } from 'drizzle-orm/pg-core';

import { timestampWithTimezone } from '../helpers';

/** The editions of the news being sent, by one batch a day. The row goes when an admin stops it, or at the end. */
export const newsSending = pgTable('news_sending', {
  edition: varchar({ length: 50 }).primaryKey(),
  startedAt: timestampWithTimezone('started_at').defaultNow().notNull(),
});
