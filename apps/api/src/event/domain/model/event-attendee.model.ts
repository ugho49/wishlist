import type { User } from '../../../user/domain/model/user.model';

import { type AttendeeId, type EventId } from '@wishlist/common';

import { AttendeeRole } from '../attendee-role.enum';

/** Minimum delay between two wishlist reminders sent to the same attendee. */
export const WISHLIST_REMINDER_COOLDOWN_IN_HOURS = 72;

/** What is shown in place of someone who left after a draw they took part in. */
export const LEFT_ATTENDEE_NAME = 'Participant supprimé';

const WISHLIST_REMINDER_COOLDOWN_IN_MS = WISHLIST_REMINDER_COOLDOWN_IN_HOURS * 60 * 60 * 1000;

export type EventAttendeeProps = {
  id: AttendeeId;
  eventId: EventId;
  user?: User;
  pendingEmail?: string;
  /** How the organizer named an invitee without an account. Dropped once they have one. */
  pendingName?: string;
  role: AttendeeRole;
  /** When an admin of the event last reminded the attendee to fill their wishlist. */
  lastRemindedAt?: Date;
  /** When they erased their data after a draw they took part in. Only their place in the draw is left. */
  leftAt?: Date;
};

export class EventAttendee {
  public readonly id: AttendeeId;
  public readonly eventId: EventId;
  public readonly user?: User;
  public readonly pendingEmail?: string;
  public readonly pendingName?: string;
  public readonly role: AttendeeRole;
  public readonly lastRemindedAt?: Date;
  public readonly leftAt?: Date;

  constructor(props: EventAttendeeProps) {
    if (props.user && props.pendingEmail) {
      throw new Error('Params "user" and "pendingEmail" cannot be provided together');
    }

    this.id = props.id;
    this.eventId = props.eventId;
    this.user = props.user;
    this.pendingEmail = props.pendingEmail;
    this.pendingName = props.pendingName;
    this.role = props.role;
    this.lastRemindedAt = props.lastRemindedAt;
    this.leftAt = props.leftAt;
  }

  static createFromExistingUser(param: {
    id: AttendeeId;
    eventId: EventId;
    user: User;
    role: AttendeeRole;
  }): EventAttendee {
    return new EventAttendee({
      id: param.id,
      eventId: param.eventId,
      user: param.user,
      pendingEmail: undefined,
      role: param.role,
    });
  }

  static createFromNonExistingUser(param: {
    id: AttendeeId;
    eventId: EventId;
    pendingEmail: string;
    pendingName?: string;
    role: AttendeeRole;
  }): EventAttendee {
    return new EventAttendee({
      id: param.id,
      eventId: param.eventId,
      user: undefined,
      pendingEmail: param.pendingEmail,
      pendingName: param.pendingName,
      role: param.role,
    });
  }

  getEmail(): string {
    return this.user?.email ?? this.pendingEmail ?? '';
  }

  getFullNameOrPendingEmail(): string {
    if (this.hasLeft()) return LEFT_ATTENDEE_NAME;

    return this.user?.firstName && this.user?.lastName
      ? `${this.user.firstName} ${this.user.lastName}`
      : (this.pendingName ?? this.pendingEmail ?? '');
  }

  isLinkedToUser(): boolean {
    return this.user !== undefined;
  }

  isTemporaryAttendee(): boolean {
    return this.pendingEmail !== undefined;
  }

  convertTemporaryAttendeeToUser(user: User) {
    if (!this.isTemporaryAttendee()) {
      throw new Error('Attendee is not a temporary attendee');
    }

    return new EventAttendee({
      ...this,
      user,
      pendingEmail: undefined,
      pendingName: undefined,
    });
  }

  hasLeft(): boolean {
    return this.leftAt !== undefined;
  }

  /**
   * Keeps the place of someone whose data is erased, and nothing about them: taking them out of a draw already made
   * would leave somebody without the person they drew.
   */
  leave(now: Date): EventAttendee {
    return new EventAttendee({
      id: this.id,
      eventId: this.eventId,
      role: AttendeeRole.PARTICIPANT,
      leftAt: now,
    });
  }

  isCreator(): boolean {
    return this.role === AttendeeRole.CREATOR;
  }

  updateRole(role: AttendeeRole): EventAttendee {
    return new EventAttendee({
      ...this,
      role,
    });
  }

  /**
   * False while the last wishlist reminder is under the cooldown: the attendee is not reminded twice in a row. Someone
   * without an account never asked for these emails: they get a single reminder.
   */
  canBeRemindedAt(now: Date): boolean {
    if (this.hasLeft()) return false;
    if (!this.lastRemindedAt) return true;
    if (this.isTemporaryAttendee()) return false;
    return now.getTime() - this.lastRemindedAt.getTime() >= WISHLIST_REMINDER_COOLDOWN_IN_MS;
  }

  remind(now: Date): EventAttendee {
    if (!this.canBeRemindedAt(now)) {
      throw new Error('Attendee was reminded too recently');
    }

    return new EventAttendee({
      ...this,
      lastRemindedAt: now,
    });
  }
}
