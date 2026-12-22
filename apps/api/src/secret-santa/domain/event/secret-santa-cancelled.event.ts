import type { EventId, UserId } from '@wishlist/common';

type CancelledAttendee = {
  email: string;
  /** Undefined for a temporary attendee (no account yet) */
  userId?: UserId;
};

export class SecretSantaCancelledEvent {
  public readonly eventTitle: string;
  public readonly eventId: EventId;
  public readonly isStandalone: boolean;
  public readonly attendees: CancelledAttendee[];

  constructor(props: {
    eventTitle: string;
    eventId: EventId;
    isStandalone: boolean;
    attendees: CancelledAttendee[];
  }) {
    this.eventId = props.eventId;
    this.eventTitle = props.eventTitle;
    this.isStandalone = props.isStandalone;
    this.attendees = props.attendees;
  }
}
