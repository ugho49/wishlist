import type { WishlistRepository } from '../../domain/wishlist.repository';

import { type EventId, type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { BadRequestException, ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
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

      // 3. Check if the wishlist stays reachable (a private one must keep at least one event)
      if (wishlist.eventIds.length === 1 && !wishlist.canStandWithoutEvent()) {
        throw new BusinessRuleException(
          'WISHLIST_NEEDS_AN_EVENT',
          'A wishlist must be linked to at least one event. Delete the wishlist instead.',
        );
      }

      // 4. Unlink wishlist from event
      const updatedWishlist = wishlist.unlinkEvent(eventId);
      this.logger.info('Saving wishlist...', { wishlistId: updatedWishlist.id, updatedFields: ['eventIds'] });
      await this.wishlistRepository.save(updatedWishlist, tx);
    });
  }
}
