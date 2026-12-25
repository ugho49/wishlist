import { relations } from 'drizzle-orm';
import { foreignKey, index, pgTable, varchar } from 'drizzle-orm/pg-core';

import { timestamps, timestampWithTimezone } from '../helpers';
import { userEmailChangeVerificationId, userId, userSessionId } from '../ids';
import { user } from './user.schema';
import { userSession } from './user-session.schema';

export const userEmailChangeVerification = pgTable(
  'user_email_change_verification',
  {
    id: userEmailChangeVerificationId().primaryKey().notNull(),
    userId: userId('user_id').notNull(),
    newEmail: varchar('new_email', { length: 200 }).notNull(),
    /** The SHA-256 of the token sent by email */
    tokenHash: varchar('token', { length: 200 }).notNull(),
    /** The SHA-256 of the token sent to the current address, to refuse the change */
    refusalTokenHash: varchar('refusal_token_hash', { length: 64 }),
    /** The session that asked for the change, the only one kept once it is confirmed */
    requestedBySessionId: userSessionId('requested_by_session_id'),
    expiredAt: timestampWithTimezone('expired_at').notNull(),
    ...timestamps,
  },
  table => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: 'user_email_change_verification_user_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.requestedBySessionId],
      foreignColumns: [userSession.id],
      name: 'user_email_change_verification_session_id_fkey',
    }).onDelete('set null'),
    index('user_email_change_verification_user_id_idx').on(table.userId),
    index('user_email_change_verification_session_id_idx').on(table.requestedBySessionId),
  ],
);

export const userEmailChangeVerificationRelations = relations(userEmailChangeVerification, ({ one }) => ({
  user: one(user, {
    fields: [userEmailChangeVerification.userId],
    references: [user.id],
  }),
}));
