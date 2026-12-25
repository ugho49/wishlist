import type { AttendeeId, EventId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { User } from '../../../user/domain/model/user.model';
import type { EventAttendee } from '../model/event-attendee.model';

export interface EventAttendeeRepository {
  newId(): AttendeeId;
  findById(id: AttendeeId): Promise<EventAttendee | undefined>;
  findByIdOrFail(id: AttendeeId): Promise<EventAttendee>;
  findByIds(ids: AttendeeId[]): Promise<EventAttendee[]>;
  findByEventId(eventId: EventId): Promise<EventAttendee[]>;
  /** Every invitation sent to an address without an account. */
  findByPendingEmail(email: string, tx?: DrizzleTransaction): Promise<EventAttendee[]>;
  /** The addresses of the invitees without an account, among these attendees, to the events that a user organizes. */
  findPendingEmailsVisibleTo(viewerId: UserId, attendeeIds: AttendeeId[]): Promise<Map<AttendeeId, string>>;
  existByEventAndEmail(param: { eventId: EventId; email: string }): Promise<boolean>;
  /**
   * Gives a user the invitations sent to their address before they had an account. Only once they proved
   * that the address is theirs. An invitation to an event that they already attend is left as it is.
   */
  linkInvitationsTo(user: User, tx?: DrizzleTransaction): Promise<void>;
  save(attendee: EventAttendee, tx?: DrizzleTransaction): Promise<void>;
  delete(id: AttendeeId, tx?: DrizzleTransaction): Promise<void>;
}
