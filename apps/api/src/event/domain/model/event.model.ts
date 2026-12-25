import type { EventId, ICurrentUser, UserId, WishlistId } from '@wishlist/common';
import type { Wishlist } from '../../../wishlist/domain/wishlist.model';
import type { EventAttendee } from './event-attendee.model';

import { isPastDay } from '../../../core/common/calendar-day';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';
import { AttendeeRole } from '../attendee-role.enum';
import { EventKind } from '../event-kind.enum';

export type EventProps = {
  id: EventId;
  title: string;
  description?: string;
  icon?: string;
  eventDate: Date;
  kind: EventKind;
  attendees: EventAttendee[];
  wishlistIds: WishlistId[];
  createdAt: Date;
  updatedAt: Date;
};

export class Event {
  public readonly id: EventId;
  public readonly title: string;
  public readonly description?: string;
  public readonly icon?: string;
  public readonly eventDate: Date;
  public readonly kind: EventKind;
  public readonly attendees: EventAttendee[];
  public readonly wishlistIds: WishlistId[];
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: EventProps) {
    this.id = props.id;
    this.title = props.title;
    this.description = props.description;
    this.icon = props.icon;
    this.eventDate = props.eventDate;
    this.kind = props.kind;
    this.attendees = orderedAttendees(props.attendees);
    this.wishlistIds = props.wishlistIds;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(param: {
    id: EventId;
    title: string;
    description?: string;
    icon?: string;
    eventDate: Date;
    kind?: EventKind;
    attendees: EventAttendee[];
  }): Event {
    if (param.attendees.length === 0) {
      throw new Error('Event must have at least one attendee');
    }

    const now = new Date();

    return new Event({
      id: param.id,
      title: param.title,
      description: param.description,
      icon: param.icon,
      eventDate: param.eventDate,
      kind: param.kind ?? EventKind.EVENT,
      attendees: param.attendees,
      wishlistIds: [],
      createdAt: now,
      updatedAt: now,
    });
  }

  update(updates: { title: string; description?: string; icon?: string; eventDate: Date }): Event {
    return new Event({
      ...this,
      ...updates,
      updatedAt: new Date(),
    });
  }

  addAttendees(attendees: EventAttendee[]): Event {
    return new Event({
      ...this,
      attendees: [...this.attendees, ...attendees],
      updatedAt: new Date(),
    });
  }

  /** A Secret Santa organized on its own: its event is only a container, never shown as an event. */
  isStandaloneSecretSanta(): boolean {
    return this.kind === EventKind.SECRET_SANTA;
  }

  /** The day of the event still counts: a Secret Santa can be drawn, and attendees reminded, until it ends. */
  isFinished(): boolean {
    return isPastDay(this.eventDate);
  }

  canEdit(currentUser: ICurrentUser): boolean {
    return this.canAccessByRole({
      currentUser,
      acceptedRoles: [AttendeeRole.CREATOR, AttendeeRole.ADMIN],
    });
  }

  canView(currentUser: ICurrentUser): boolean {
    return this.canAccessByRole({
      currentUser,
      acceptedRoles: [AttendeeRole.CREATOR, AttendeeRole.ADMIN, AttendeeRole.PARTICIPANT],
    });
  }

  /** In a standalone Secret Santa, everyone has a list for oneself: seeing who offers what would spoil the draw. */
  accepts(wishlist: Wishlist): boolean {
    return !this.isStandaloneSecretSanta() || wishlist.mode === WishlistMode.SURPRISE;
  }

  canAddWishlist(currentUserId: UserId): boolean {
    return this.attendees.some(a => a.user?.id === currentUserId);
  }

  /**
   * The attendees who have not filled a wishlist for this event yet: they manage (own or co-own) none of the
   * `filledWishlists` linked to the event. Pending invitees (no account yet) never have one.
   *
   * @param filledWishlists lists with at least one wish added by their managers (suggestions do not count)
   */
  attendeesWithoutWishlist(filledWishlists: Wishlist[]): EventAttendee[] {
    const eventWishlists = filledWishlists.filter(wishlist => wishlist.isLinkedToEvent(this.id));

    return this.presentAttendees().filter(attendee => {
      const userId = attendee.user?.id;
      if (!userId) return true;
      return !eventWishlists.some(wishlist => wishlist.isOwnerOrCoOwner(userId));
    });
  }

  /** Without those who left: only the draw they took part in still knows their place. */
  presentAttendees(): EventAttendee[] {
    return this.attendees.filter(attendee => !attendee.hasLeft());
  }

  hasPendingAttendee(): boolean {
    return this.attendees.some(attendee => attendee.isTemporaryAttendee());
  }

  /** Those who may have entered the address of a guest, as they are named to them. */
  organizerNames(): string[] {
    return this.attendees.flatMap(({ user, role }) =>
      user && role !== AttendeeRole.PARTICIPANT ? [`${user.firstName} ${user.lastName}`] : [],
    );
  }

  /** Who takes the event over when this attendee deletes their account: an admin of it first, always with an account. */
  findSuccessorOf(leaver: EventAttendee): EventAttendee | undefined {
    const candidates = this.attendees.filter(attendee => attendee.isLinkedToUser() && attendee.id !== leaver.id);
    return candidates.find(attendee => attendee.role === AttendeeRole.ADMIN) ?? candidates[0];
  }

  private canAccessByRole(params: { currentUser: ICurrentUser; acceptedRoles: AttendeeRole[] }): boolean {
    const { currentUser, acceptedRoles } = params;
    if (currentUser.isAdmin) return true;
    const attendee = this.attendees.find(a => a.user?.id === currentUser.id);
    if (!attendee) return false;
    return acceptedRoles.includes(attendee.role);
  }
}

function orderedAttendees(attendees: EventAttendee[]): EventAttendee[] {
  return [...attendees].sort((left, right) => {
    if (left.isCreator() !== right.isCreator()) {
      return left.isCreator() ? -1 : 1;
    }
    return left.id.localeCompare(right.id);
  });
}
