import type { EventId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { Event } from '../../event/domain/model/event.model';
import type { EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import type { User } from '../../user/domain/model/user.model';
import type { UserRepository } from '../../user/domain/repository/user.repository';
import type { Wishlist } from '../../wishlist/domain/wishlist.model';
import type { WishlistRepository } from '../../wishlist/domain/wishlist.repository';

import { uniqBy } from 'lodash';

import { AttendeeRole } from '../../event/domain/attendee-role.enum';
import { EventAttendee } from '../../event/domain/model/event-attendee.model';

export type SecretSantaInvitee = {
  email: string;
  /** How the organizer calls them: shown until they have an account. */
  name?: string;
};

/** Each email once, without the ones to leave out (the organizer, people already taking part). */
export function uniqueInvitees(invitees: SecretSantaInvitee[], excludedEmails: string[]): SecretSantaInvitee[] {
  return uniqBy(invitees, invitee => invitee.email).filter(invitee => !excludedEmails.includes(invitee.email));
}

/** The attendees of invited people: linked to their account when they have one, pending otherwise. */
export async function toInvitedAttendees(params: {
  eventId: EventId;
  invitees: SecretSantaInvitee[];
  userRepository: UserRepository;
  attendeeRepository: EventAttendeeRepository;
  tx?: DrizzleTransaction;
}): Promise<EventAttendee[]> {
  const { eventId, invitees, userRepository, attendeeRepository, tx } = params;
  if (invitees.length === 0) return [];

  const emails = invitees.map(invitee => invitee.email);
  const users = await userRepository.findVerifiedByEmails(emails, tx);
  const usersByEmail = new Map<string, User>(users.map(user => [user.email, user]));

  return invitees.map(invitee => {
    const id = attendeeRepository.newId();
    const user = usersByEmail.get(invitee.email);
    const role = AttendeeRole.PARTICIPANT;

    return user
      ? EventAttendee.createFromExistingUser({ id, eventId, user, role })
      : EventAttendee.createFromNonExistingUser({
          id,
          eventId,
          role,
          pendingEmail: invitee.email,
          pendingName: invitee.name,
        });
  });
}

/** The person to show as the organizer of the Secret Santa. */
export function organizerOf(event: Event): User | undefined {
  return event.attendees.find(attendee => attendee.isCreator())?.user;
}

/**
 * Takes the lists out of a standalone Secret Santa. The ones never filled were made by the app for it: they go with it.
 * The others stay in the lists of their owner.
 */
export async function leaveSecretSanta(params: {
  wishlists: Wishlist[];
  eventId: EventId;
  wishlistRepository: WishlistRepository;
  tx: DrizzleTransaction;
}): Promise<void> {
  const { wishlists, eventId, wishlistRepository, tx } = params;
  if (wishlists.length === 0) return;

  const filledIds = new Set((await wishlistRepository.findFilledByEventIds([eventId], tx)).map(({ id }) => id));

  for (const wishlist of wishlists) {
    const unlinked = wishlist.unlinkEvent(eventId);
    const isUseless = !filledIds.has(wishlist.id) && unlinked.eventIds.length === 0 && !unlinked.canStandWithoutEvent();

    if (isUseless) await wishlistRepository.delete(wishlist.id, tx);
    else await wishlistRepository.save(unlinked, tx);
  }
}
