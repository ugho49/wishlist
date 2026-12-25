import type { UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { Event } from '../../event/domain/model/event.model';
import type { EventRepository } from '../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import type { SecretSanta } from '../../secret-santa/domain/model/secret-santa.model';
import type { SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../secret-santa/domain/repository/secret-santa-user.repository';
import type { Wishlist } from '../../wishlist/domain/wishlist.model';
import type { WishlistRepository } from '../../wishlist/domain/wishlist.repository';
import type { UserRepository } from '../domain/repository/user.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';
import { sortBy } from 'lodash';

import { BucketService } from '../../core/bucket/bucket.service';
import { TransactionManager } from '../../core/database/transaction-manager';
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
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly bucketService: BucketService,
    private readonly transactionManager: TransactionManager,
  ) {}

  async erase(userId: UserId): Promise<void> {
    const eventIds = await this.eventRepository.findIdsByUserId(userId);
    const secretSantas = await this.secretSantaRepository.findByEventIds(eventIds);

    await this.transactionManager.runInTransaction(async tx => {
      // Always locked in the same order, so that two deletions never wait for each other
      const secretSantaByEventId = new Map<string, SecretSanta>();
      for (const { id } of sortBy(secretSantas, 'id')) {
        const secretSanta = await this.secretSantaRepository.lockByIdOrFail(id, tx);
        secretSantaByEventId.set(secretSanta.eventId, secretSanta);
      }

      for (const eventId of sortBy(eventIds)) {
        const event = await this.eventRepository.lockByIdOrFail(eventId, tx);
        await this.leaveEvent({ userId, event, secretSanta: secretSantaByEventId.get(eventId), tx });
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

  private async leaveEvent(params: {
    userId: UserId;
    event: Event;
    secretSanta?: SecretSanta;
    tx: DrizzleTransaction;
  }): Promise<void> {
    const { userId, event, secretSanta, tx } = params;
    const attendee = event.attendees.find(({ user }) => user?.id === userId);
    if (!attendee) return;

    const successor = event.findSuccessorOf(attendee);
    const isDrawRunning = secretSanta?.isStarted() === true && !event.isFinished();

    // Nobody is left to see it, unless guests without an account still have to open their draw
    if (!successor && !(isDrawRunning && event.hasPendingAttendee())) {
      this.logger.info('Deleting the event nobody else can open...', { userId, eventId: event.id });
      if (secretSanta) await this.secretSantaRepository.delete(secretSanta.id, tx);
      await this.eventRepository.delete(event.id, tx);
      return;
    }

    const participation = secretSanta?.users.find(user => user.attendeeId === attendee.id);

    if (participation && secretSanta?.isStarted()) {
      this.logger.info('Keeping the place of the user in the draw...', { userId, secretSantaId: secretSanta.id });
      await this.secretSantaUserRepository.saveAll([participation.closeRevealLink()], tx);
      await this.attendeeRepository.save(attendee.leave(new Date()), tx);
    } else {
      if (participation) await this.secretSantaUserRepository.delete(participation, tx);
      await this.attendeeRepository.delete(attendee.id, tx);
    }

    if (attendee.isCreator() && successor) {
      this.logger.info('Handing the event over...', { userId, eventId: event.id, attendeeId: successor.id });
      await this.attendeeRepository.save(successor.updateRole(AttendeeRole.CREATOR), tx);
    }
  }

  /** The lists shared with a co-owner become theirs. Returns the others, deleted. */
  private async giveUpWishlists(userId: UserId, tx: DrizzleTransaction): Promise<Wishlist[]> {
    const deleted: Wishlist[] = [];

    for (const wishlist of await this.wishlistRepository.findByOwner(userId, tx)) {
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
