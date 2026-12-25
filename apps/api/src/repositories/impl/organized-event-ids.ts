import type { UserId } from '@wishlist/common';
import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { and, eq, inArray } from 'drizzle-orm';

import { AttendeeRole } from '../../event/domain/attendee-role.enum';

/** Subquery: the events that a user runs, as their creator or one of their admins (see `Event.canEdit`). */
export function organizedEventIds(db: DrizzleDatabase, userId: UserId) {
  return db
    .select({ eventId: schema.eventAttendee.eventId })
    .from(schema.eventAttendee)
    .where(
      and(
        eq(schema.eventAttendee.userId, userId),
        inArray(schema.eventAttendee.role, [AttendeeRole.CREATOR, AttendeeRole.ADMIN]),
      ),
    );
}
