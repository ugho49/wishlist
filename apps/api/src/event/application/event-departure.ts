import type { EventId, UserId, WishlistId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { WishlistItemRepository } from '../../item/domain/wishlist-item.repository';
import type { SecretSanta } from '../../secret-santa/domain/model/secret-santa.model';
import type { SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../secret-santa/domain/repository/secret-santa-user.repository';
import type { WishlistRepository } from '../../wishlist/domain/wishlist.repository';
import type { Event } from '../domain/model/event.model';
import type { EventAttendee } from '../domain/model/event-attendee.model';
import type { EventRepository } from '../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../domain/repository/event-attendee.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';
import { sortBy } from 'lodash';

import { BucketService } from '../../core/bucket/bucket.service';

export type EventWithDraw = { event: Event; secretSanta?: SecretSanta };

/** The one way out of an event, for one person or for everybody: their place in the draw, then their lists. */
@Injectable()
export class EventDeparture {
  private readonly logger = getLogger(EventDeparture.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly itemRepository: WishlistItemRepository,
    private readonly bucketService: BucketService,
  ) {}

  /** Always locks in the same order, so that two departures never wait for each other. */
  async lock(eventIds: EventId[], tx: DrizzleTransaction): Promise<EventWithDraw[]> {
    const secretSantas = await this.secretSantaRepository.findByEventIds(eventIds, tx);
    const secretSantaByEventId = new Map<EventId, SecretSanta>();
    for (const { id } of sortBy(secretSantas, 'id')) {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(id, tx);
      secretSantaByEventId.set(secretSanta.eventId, secretSanta);
    }

    const locked: EventWithDraw[] = [];
    for (const eventId of sortBy(eventIds)) {
      const event = await this.eventRepository.lockByIdOrFail(eventId, tx);
      locked.push({ event, secretSanta: secretSantaByEventId.get(eventId) });
    }
    return locked;
  }

  /** Like {@link lock}, for a single event. */
  async lockOne(eventId: EventId, tx: DrizzleTransaction): Promise<EventWithDraw> {
    const [locked] = await this.lock([eventId], tx);
    return locked as EventWithDraw;
  }

  /** In a draw already made, their place stays, with nothing about them: somebody has to offer them a gift. */
  async leave(attendee: EventAttendee, { secretSanta }: EventWithDraw, tx: DrizzleTransaction): Promise<void> {
    const participation = secretSanta?.users.find(user => user.attendeeId === attendee.id);

    if (participation && secretSanta?.isStarted()) {
      this.logger.info('Keeping their place in the draw...', {
        attendeeId: attendee.id,
        secretSantaId: secretSanta.id,
      });
      await this.secretSantaUserRepository.saveAll([participation.closeRevealLink()], tx);
      await this.attendeeRepository.save(attendee.leave(new Date()), tx);
      return;
    }

    if (participation) await this.secretSantaUserRepository.delete(participation, tx);
    await this.attendeeRepository.delete(attendee.id, tx);
  }

  /**
   * Takes the lists of someone, or of everybody, out of an event. A list never loses a wish: it stays with its owner,
   * who is alone to see it if nothing else shares it. An empty one goes with its last event, unless it is public.
   * Returns the deleted ones, for {@link removeLogos}.
   */
  async takeListsOut(
    { event, ownerId }: { event: Event; ownerId?: UserId },
    tx: DrizzleTransaction,
  ): Promise<WishlistId[]> {
    const linked = await this.wishlistRepository.findByEvent(event.id, tx);
    const wishlistIds = linked.filter(list => !ownerId || list.isOwner(ownerId)).map(({ id }) => id);
    if (wishlistIds.length === 0) return [];

    const wishlists = await this.wishlistRepository.lockByIds(wishlistIds, tx);
    const items = await this.itemRepository.findByWishlistIds(wishlistIds, tx);
    const filledIds = new Set(items.map(({ wishlistId }) => wishlistId));
    const deletedIds: WishlistId[] = [];

    for (const wishlist of wishlists) {
      const unlinked = wishlist.unlinkEvent(event.id);

      if (filledIds.has(wishlist.id) || unlinked.eventIds.length > 0 || unlinked.isPublic) {
        await this.wishlistRepository.save(unlinked, tx);
      } else {
        await this.wishlistRepository.delete(wishlist.id, tx);
        deletedIds.push(wishlist.id);
      }
    }

    this.logger.info('Lists taken out of the event', { eventId: event.id, wishlistIds, deletedIds });
    return deletedIds;
  }

  /** Once the transaction is over. The departure stands even when a file cannot be deleted. */
  async removeLogos(wishlistIds: WishlistId[]): Promise<void> {
    for (const wishlistId of wishlistIds) {
      try {
        await this.bucketService.removeIfExist({ destination: this.bucketService.getLogoDestination(wishlistId) });
      } catch (error) {
        this.logger.error('Fail to delete the logo of a deleted list', { wishlistId, error });
      }
    }
  }

  /** The Secret Santa goes first: its participants reference the attendees, which go with the event. */
  async deleteEvent({ event, secretSanta }: EventWithDraw, tx: DrizzleTransaction): Promise<void> {
    this.logger.info('Deleting event...', { eventId: event.id, secretSantaId: secretSanta?.id });
    if (secretSanta) await this.secretSantaRepository.delete(secretSanta.id, tx);
    await this.eventRepository.delete(event.id, tx);
  }
}
