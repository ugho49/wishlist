import type { ICurrentUser, ItemId } from '@wishlist/common';
import type { WishlistItemRepository } from '../../../item/domain/repository/wishlist-item.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { RunningDrawParticipants } from '../../../item/application/running-draw-participants';
import { type PublicWishlistItemView, toPublicItemView } from '../public-wishlist-item';

/** Enough for a family, too few to empty a list: its owner may not even see who reserved the items. */
const MAX_RESERVATIONS_PER_PERSON = 10;

export type SetPublicItemReservationInput = {
  currentUser: ICurrentUser;
  token: string;
  itemId: ItemId;
  reserved: boolean;
};

/**
 * Reserves an item from the public link, or gives it back. It states the wanted result instead of toggling:
 * the reservation asked before signing up is replayed on return, and must not cancel itself.
 *
 * Unlike the lists of an event, where relatives can join a gift, an item is reserved by one person:
 * the guests of a wedding do not know each other.
 */
@Injectable()
export class SetPublicItemReservationUseCase {
  private readonly logger = getLogger(SetPublicItemReservationUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly itemRepository: WishlistItemRepository,
    private readonly userRepository: UserRepository,
    private readonly runningDrawParticipants: RunningDrawParticipants,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: SetPublicItemReservationInput): Promise<PublicWishlistItemView> {
    const { currentUser, itemId, reserved } = command;
    // The token opens the list to anyone: it stays out of the logs.
    this.logger.info('Set public item reservation request received', { currentUser, itemId, reserved });

    const wishlist = await this.wishlistRepository.findByPublicToken(command.token);
    if (!wishlist) throw new NotFoundException('Wishlist not found');

    if (wishlist.isSurpriseFor(currentUser.id)) {
      throw new ForbiddenException('You cannot reserve an item of your own list');
    }

    const user = await this.userRepository.findByIdOrFail(currentUser.id);
    // Giving an item back stays possible
    if (reserved && !user.isEmailVerified()) {
      throw new BusinessRuleException('EMAIL_NOT_VERIFIED', 'The email of the user must be verified first');
    }

    const duringDraw = await this.runningDrawParticipants.includes({ wishlist, userId: user.id });

    const item = await this.transactionManager.runInTransaction(async tx => {
      // One reservation at a time for each person, or several asked at once would go over the limit
      await this.userRepository.lockById(user.id, tx);
      const current = await this.itemRepository.lockByIdOrFail(itemId, tx);

      if (current.wishlistId !== wishlist.id || current.isSuggested) {
        throw new NotFoundException('Item not found');
      }

      if (reserved && current.isTakenBySomeone() && !current.isTakenBy(user.id)) {
        throw new BusinessRuleException('ITEM_ALREADY_RESERVED', 'This item is already reserved');
      }

      if (reserved && !current.isTakenBy(user.id)) {
        const count = await this.itemRepository.countReservedByUser({ wishlistId: wishlist.id, userId: user.id }, tx);

        if (count >= MAX_RESERVATIONS_PER_PERSON) {
          throw new BusinessRuleException('TOO_MANY_RESERVATIONS', 'Too many items reserved on this list');
        }
      }

      const updated = reserved ? current.check(user, { duringDraw }) : current.uncheck(user.id);
      if (updated !== current) await this.itemRepository.saveReservation({ item: updated, userId: user.id }, tx);

      return updated;
    });

    return toPublicItemView({ wishlist, item, viewerId: user.id });
  }
}
