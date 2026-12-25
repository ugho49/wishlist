import { relations, sql } from 'drizzle-orm';
import { check, foreignKey, index, pgEnum, pgTable, unique, varchar } from 'drizzle-orm/pg-core';

import { AttendeeRole } from '../../src/event/domain/attendee-role.enum';
import { tsEnumToPgEnum } from '../enum';
import { timestampWithTimezone } from '../helpers';
import { attendeeId, eventId, userId } from '../ids';
import { event } from './event.schema';
import { secretSantaUser } from './secret-santa-user.schema';
import { user } from './user.schema';

export const attendeeRoleEnum = pgEnum('attendee_role', tsEnumToPgEnum(AttendeeRole));

export const eventAttendee = pgTable(
  'event_attendee',
  {
    id: attendeeId().primaryKey().notNull(),
    eventId: eventId('event_id').notNull(),
    userId: userId('user_id'),
    tempUserEmail: varchar('temp_user_email', { length: 200 }),
    tempUserName: varchar('temp_user_name', { length: 100 }),
    role: attendeeRoleEnum().default(AttendeeRole.PARTICIPANT).notNull(),
    lastRemindedAt: timestampWithTimezone('last_reminded_at'),
    /** Someone erased after a draw they took part in: neither a user nor an email, only a place in the draw. */
    leftAt: timestampWithTimezone('left_at'),
  },
  table => [
    foreignKey({ columns: [table.eventId], foreignColumns: [event.id] }).onDelete('cascade'),
    foreignKey({ columns: [table.userId], foreignColumns: [user.id] }).onDelete('cascade'),
    // Two constraints: an attendee has a user, an email, or neither once they left, and a null equals nothing
    unique('event_attendee_event_id_user_id_key').on(table.eventId, table.userId),
    unique('event_attendee_event_id_temp_user_email_key').on(table.eventId, table.tempUserEmail),
    index('event_attendee_user_id_idx').on(table.userId),
    check('chk_user', sql`num_nonnulls(user_id, temp_user_email, left_at) = 1`),
  ],
);

export const eventAttendeeRelations = relations(eventAttendee, ({ one, many }) => ({
  event: one(event, {
    fields: [eventAttendee.eventId],
    references: [event.id],
  }),
  user: one(user, {
    fields: [eventAttendee.userId],
    references: [user.id],
  }),
  secretSantaUsers: many(secretSantaUser),
}));
