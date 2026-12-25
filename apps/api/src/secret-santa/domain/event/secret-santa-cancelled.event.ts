import type { AttendeeId, EventId, UserId } from '@wishlist/common';

type CancelledAttendee = {
  attendeeId: AttendeeId;
  email: string;
  /** Undefined for a temporary attendee (no account yet) */
  userId?: UserId;
};

export class SecretSantaCancelledEvent {
  public readonly eventTitle: string;
  public readonly eventId: EventId;
  /** The names of those who may have entered the address of a participant without an account */
  public readonly organizers: string[];
  public readonly isStandalone: boolean;
  public readonly attendees: CancelledAttendee[];

  constructor(props: {
    eventTitle: string;
    eventId: EventId;
    organizers: string[];
    isStandalone: boolean;
    attendees: CancelledAttendee[];
  }) {
    this.eventId = props.eventId;
    this.organizers = props.organizers;
    this.eventTitle = props.eventTitle;
    this.isStandalone = props.isStandalone;
    this.attendees = props.attendees;
  }
}
