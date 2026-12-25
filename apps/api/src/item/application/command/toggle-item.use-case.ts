import type { WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';

import { type ICurrentUser, type ItemId, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { Wishlist } from '../../../wishlist/domain/model/wishlist.model';
import { type WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';
import { type ItemTaker, WishlistItem } from '../../domain/model/wishlist-item.model';
import { RunningDrawParticipants } from '../running-draw-participants';

export type ToggleItemInput = {
  currentUser: ICurrentUser;
  itemId: ItemId;
  /** The wanted state. Without it, the reservation of the user is reversed. */
  reserved?: boolean;
};

export type ToggleItemOutput = {
  wishlistId: WishlistId;
  takers: ItemTaker[];
};

@Injectable()
export class ToggleItemUseCase {
  private readonly logger = getLogger(ToggleItemUseCase.name);

  constructor(
    private readonly itemRepository: WishlistItemRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly userRepository: UserRepository,
    private readonly runningDrawParticipants: RunningDrawParticipants,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: ToggleItemInput): Promise<ToggleItemOutput> {
    this.logger.info('Toggle item request received', { command });
    const item = await this.itemRepository.findByIdOrFail(command.itemId);
    const hasAccess = await this.wishlistRepository.hasAccess({
      wishlistId: item.wishlistId,
      userId: command.currentUser.id,
    });

    if (!hasAccess) {
      throw new ForbiddenException('You cannot toggle this item, you are not the owner of the list or a participant');
    }

    const wishlist = await this.wishlistRepository.findByIdOrFail(item.wishlistId);

    this.checkCanReserve({ item, wishlist, currentUser: command.currentUser });

    const user = await this.userRepository.findByIdOrFail(command.currentUser.id);
    const duringDraw = await this.runningDrawParticipants.includes({ wishlist, userId: user.id });

    const { takers } = await this.transactionManager.runInTransaction(async tx => {
      const current = await this.itemRepository.lockByIdOrFail(item.id, tx);
      const reserved = command.reserved ?? !current.isTakenBy(user.id);
      const updated = reserved ? current.check(user, { duringDraw }) : current.uncheck(user.id);

      await this.itemRepository.saveReservation({ item: updated, userId: user.id }, tx);

      return updated;
    });

    return { wishlistId: wishlist.id, takers };
  }

  private checkCanReserve(params: { item: WishlistItem; wishlist: Wishlist; currentUser: ICurrentUser }): void {
    const { item, wishlist, currentUser } = params;
    if (!wishlist.isSurpriseFor(currentUser.id)) return;

    if (item.isSuggested) {
      throw new NotFoundException('Item not found');
    }

    throw new ForbiddenException('You cannot check your own items');
  }
}
