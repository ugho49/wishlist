import type { AttendeeId, EventId, UserId } from '@wishlist/common';

type Drawn = {
  attendeeId: AttendeeId;
  email: string;
  /** Undefined for a temporary attendee (no account yet) */
  userId?: UserId;
  /** Opens the draw without an account */
  revealToken?: string;
};

export class SecretSantaStartedEvent {
  public readonly eventTitle: string;
  public readonly eventId: EventId;
  /** The names of those who may have entered the address of a participant without an account */
  public readonly organizers: string[];
  public readonly description?: string;
  public readonly budget?: number;
  /** Organized on its own, without an event to show */
  public readonly isStandalone: boolean;
  public readonly drawns: Drawn[];

  constructor(props: {
    eventTitle: string;
    eventId: EventId;
    organizers: string[];
    description?: string;
    budget?: number;
    isStandalone: boolean;
    drawns: Drawn[];
  }) {
    this.eventId = props.eventId;
    this.organizers = props.organizers;
    this.eventTitle = props.eventTitle;
    this.description = props.description;
    this.budget = props.budget;
    this.isStandalone = props.isStandalone;
    this.drawns = props.drawns;
  }
}
