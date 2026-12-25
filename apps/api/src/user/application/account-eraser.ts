import type { UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { EventRepository } from '../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import type { Wishlist } from '../../wishlist/domain/wishlist.model';
import type { WishlistRepository } from '../../wishlist/domain/wishlist.repository';
import type { UserRepository } from '../domain/repository/user.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { BucketService } from '../../core/bucket/bucket.service';
import { TransactionManager } from '../../core/database/transaction-manager';
import { EventDeparture, type EventWithDraw } from '../../event/application/event-departure';
import { AttendeeRole } from '../../event/domain/attendee-role.enum';

/**
 * Deletes a user and everything about them, without breaking what they share with others: the draws already made,
 * the events they organize and the lists they manage with someone. The caller checks who may ask for it.
 */
@Injectable()
export class AccountEraser {
  private readonly logger = getLogger(AccountEraser.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly bucketService: BucketService,
    private readonly eventDeparture: EventDeparture,
    private readonly transactionManager: TransactionManager,
  ) {}

  async erase(userId: UserId): Promise<void> {
    const eventIds = await this.eventRepository.findIdsByUserId(userId);

    await this.transactionManager.runInTransaction(async tx => {
      for (const locked of await this.eventDeparture.lock(eventIds, tx)) {
        await this.leaveEvent(userId, locked, tx);
      }

      const deletedWishlists = await this.giveUpWishlists(userId, tx);

      // Takes with it the accounts, sessions, reservations, settings and the attendances left
      this.logger.info('Deleting user...', { userId });
      await this.userRepository.delete(userId, tx);

      // Within the transaction: when a file cannot be deleted, nothing is, and the user can ask again
      this.logger.info('Removing the files of the user...', { userId, wishlists: deletedWishlists.length });
      await Promise.all(
        [
          `pictures/${userId}/`, // TODO: to be removed
          `pictures/users/${userId}/`,
          ...deletedWishlists.map(wishlist => this.bucketService.getLogoDestination(wishlist.id)),
        ].map(destination => this.bucketService.removeIfExist({ destination })),
      );
    });
  }

  private async leaveEvent(userId: UserId, locked: EventWithDraw, tx: DrizzleTransaction): Promise<void> {
    const { event, secretSanta } = locked;
    const attendee = event.attendees.find(({ user }) => user?.id === userId);
    if (!attendee) return;

    const successor = event.findSuccessorOf(attendee);
    const isDrawRunning = secretSanta?.isStarted() === true && !event.isFinished();

    // Nobody is left to see it, unless guests without an account still have to open their draw
    if (!successor && !(isDrawRunning && event.hasPendingAttendee())) {
      await this.eventDeparture.deleteEvent(locked, tx);
      return;
    }

    await this.eventDeparture.leave(attendee, locked, tx);

    if (attendee.isCreator() && successor) {
      this.logger.info('Handing the event over...', { userId, eventId: event.id, attendeeId: successor.id });
      await this.attendeeRepository.save(successor.updateRole(AttendeeRole.CREATOR), tx);
    }
  }

  /** The lists shared with a co-owner become theirs. Returns the others, deleted. */
  private async giveUpWishlists(userId: UserId, tx: DrizzleTransaction): Promise<Wishlist[]> {
    const deleted: Wishlist[] = [];

    const owned = await this.wishlistRepository.findByOwner(userId, tx);
    const wishlists = await this.wishlistRepository.lockByIds(
      owned.map(({ id }) => id),
      tx,
    );

    for (const wishlist of wishlists.filter(({ ownerId }) => ownerId === userId)) {
      if (wishlist.coOwnerId) {
        await this.wishlistRepository.save(wishlist.handToCoOwner(), tx);
      } else {
        await this.wishlistRepository.delete(wishlist.id, tx);
        deleted.push(wishlist);
      }
    }

    return deleted;
  }
}
