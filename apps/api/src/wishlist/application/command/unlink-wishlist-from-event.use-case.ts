import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { WishlistRepository } from '../../domain/wishlist.repository';

import { type EventId, type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { BadRequestException, ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';

export type UnlinkWishlistFromEventInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  eventId: EventId;
};

@Injectable()
export class UnlinkWishlistFromEventUseCase {
  private readonly logger = getLogger(UnlinkWishlistFromEventUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly eventRepository: EventRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: UnlinkWishlistFromEventInput): Promise<void> {
    this.logger.info('Unlink wishlist from event request received', { command });
    const { currentUser, wishlistId, eventId } = command;

    await this.transactionManager.runInTransaction(async tx => {
      // 1. Find wishlist and check ownership
      const wishlist = await this.wishlistRepository.lockByIdOrFail(wishlistId, tx);

      if (!wishlist.isOwnerOrCoOwner(currentUser.id)) {
        throw new ForbiddenException('Only the owner or co-owner of the list can update it');
      }

      // 2. Check if wishlist is linked to this event
      if (!wishlist.isLinkedToEvent(eventId)) {
        throw new BadRequestException('Wishlist is not linked to this event');
      }

      // 3. A participant of a standalone secret santa always has a list in it
      const event = await this.eventRepository.findByIdOrFail(eventId, tx);
      if (event.isStandaloneSecretSanta() && wishlist.eventIds.length === 1) {
        throw new ForbiddenException('This list is made for its standalone secret santa');
      }

      // 4. Unlink wishlist from event: without any other, a private list is only seen by those who manage it
      const updatedWishlist = wishlist.unlinkEvent(eventId);
      this.logger.info('Saving wishlist...', { wishlistId: updatedWishlist.id, updatedFields: ['eventIds'] });
      await this.wishlistRepository.save(updatedWishlist, tx);
    });
  }
}
