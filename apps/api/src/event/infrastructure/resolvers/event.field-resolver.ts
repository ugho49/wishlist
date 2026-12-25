import type { UserId } from '@wishlist/common';

import { Loader, Parent, ResolveField, Resolver } from '@znight/graphql';

import { CurrentUserId } from '../../../auth/infrastructure/decorators/user.decorator';
import {
  type AttendeeRole,
  type Event,
  type EventAttendee,
  EventAttendeeStatus,
  type SecretSanta,
  type Wishlist,
} from '../../../gql/generated-types';
import { SecretSantasByEventId } from '../../../secret-santa/infrastructure/secret-santa.dataloader';
import { WishlistsById } from '../../../wishlist/infrastructure/wishlist.dataloader';
import { AttendeesWithoutWishlistByEventId } from '../event.dataloader';
import { VisiblePendingEmailsByAttendeeId } from '../event-attendee.dataloader';

@Resolver('Event')
export class EventFieldResolver {
  @ResolveField()
  async wishlists(@Parent() event: Event, @Loader() wishlistsLoader: Loader<WishlistsById>): Promise<Wishlist[]> {
    if (event.wishlistIds.length === 0) return [];
    const wishlists = await wishlistsLoader.loadMany(event.wishlistIds);
    return wishlists.filter((wishlist): wishlist is Wishlist => wishlist !== null);
  }

  @ResolveField()
  myRole(@Parent() event: Event, @CurrentUserId() currentUserId: UserId): AttendeeRole | null {
    return event.attendees.find(attendee => attendee.user?.id === currentUserId)?.role ?? null;
  }

  @ResolveField()
  secretSanta(
    @Parent() event: Event,
    @Loader() secretSantasLoader: Loader<SecretSantasByEventId>,
  ): Promise<SecretSanta | null> {
    return secretSantasLoader.load(event.id);
  }

  @ResolveField()
  attendeesWithoutWishlist(
    @Parent() event: Event,
    @Loader() attendeesWithoutWishlistLoader: Loader<AttendeesWithoutWishlistByEventId>,
  ): Promise<EventAttendee[]> {
    return attendeesWithoutWishlistLoader.load(event.id);
  }
}

@Resolver('EventAttendee')
export class EventAttendeeFieldResolver {
  @ResolveField()
  async pendingEmail(
    @Parent() attendee: EventAttendee,
    @Loader() pendingEmailsLoader: Loader<VisiblePendingEmailsByAttendeeId>,
  ): Promise<string | null> {
    if (attendee.status !== EventAttendeeStatus.Invited) return null;
    return await pendingEmailsLoader.load(attendee.id);
  }
}
