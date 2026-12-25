import type { WishlistRepository } from '../../domain/wishlist.repository';

import { type EventId, type ICurrentUser, MAX_EVENTS_BY_LIST, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { BadRequestException, ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';

export type LinkWishlistToEventInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  eventId: EventId;
};

@Injectable()
export class LinkWishlistToEventUseCase {
  private readonly logger = getLogger(LinkWishlistToEventUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly eventRepository: EventRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: LinkWishlistToEventInput): Promise<void> {
    this.logger.info('Link wishlist to event request received', { command });
    const { currentUser, wishlistId, eventId } = command;

    await this.transactionManager.runInTransaction(async tx => {
      // The event first, like everything that takes someone out of it with their lists
      const event = await this.eventRepository.lockByIdOrFail(eventId, tx);
      const wishlist = await this.wishlistRepository.lockByIdOrFail(wishlistId, tx);

      if (!wishlist.isOwnerOrCoOwner(currentUser.id)) {
        throw new ForbiddenException('Only the owner or co-owner of the list can update it');
      }

      if (!event.canAddWishlist(currentUser.id)) {
        throw new ForbiddenException('You cannot add the wishlist to this event');
      }

      if (!event.accepts(wishlist)) {
        throw new BusinessRuleException(
          'SURPRISE_LIST_REQUIRED',
          'Only a list in surprise mode can be linked to a standalone secret santa',
        );
      }

      if (wishlist.eventIds.length >= MAX_EVENTS_BY_LIST) {
        throw new BusinessRuleException(
          'TOO_MANY_EVENTS',
          `You cannot link your list to more than ${MAX_EVENTS_BY_LIST} events`,
        );
      }

      if (wishlist.isLinkedToEvent(eventId)) {
        throw new BadRequestException('Wishlist is already linked to this event');
      }

      const updatedWishlist = wishlist.linkEvent(eventId);

      this.logger.info('Saving wishlist...', { wishlistId: updatedWishlist.id, updatedFields: ['eventIds'] });
      await this.wishlistRepository.save(updatedWishlist, tx);
    });
  }
}
