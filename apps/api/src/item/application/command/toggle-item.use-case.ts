import type { WishlistItemRepository } from '../../domain/wishlist-item.repository';

import { type ICurrentUser, type ItemId, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { Wishlist } from '../../../wishlist/domain/wishlist.model';
import { type WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import { type ItemTaker, WishlistItem } from '../../domain/wishlist-item.model';
import { RunningDrawParticipants } from '../running-draw-participants';

export type ToggleItemInput = {
  currentUser: ICurrentUser;
  itemId: ItemId;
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

    const updatedItem = item.isTakenBy(command.currentUser.id)
      ? await this.uncheck({ item, wishlist, currentUser: command.currentUser })
      : await this.check({ item, wishlist, currentUser: command.currentUser });

    return {
      wishlistId: updatedItem.wishlistId,
      takers: updatedItem.takers,
    };
  }

  private async check(params: {
    item: WishlistItem;
    wishlist: Wishlist;
    currentUser: ICurrentUser;
  }): Promise<WishlistItem> {
    this.logger.info('Checking item...', { itemId: params.item.id });
    const { item, currentUser, wishlist } = params;

    if (wishlist.isSurpriseFor(currentUser.id)) {
      if (item.isSuggested) {
        throw new NotFoundException('Item not found');
      }

      throw new ForbiddenException('You cannot check your own items');
    }

    const user = await this.userRepository.findByIdOrFail(currentUser.id);
    const duringDraw = await this.runningDrawParticipants.includes({ wishlist, userId: user.id });
    const updatedItem = item.check(user, { duringDraw });

    await this.itemRepository.save(updatedItem);

    return updatedItem;
  }

  private async uncheck(params: {
    item: WishlistItem;
    wishlist: Wishlist;
    currentUser: ICurrentUser;
  }): Promise<WishlistItem> {
    this.logger.info('Unchecking item...', { itemId: params.item.id });
    const { item, wishlist, currentUser } = params;

    if (wishlist.isSurpriseFor(currentUser.id)) {
      if (item.isSuggested) {
        throw new NotFoundException('Item not found');
      }

      throw new ForbiddenException('You cannot uncheck your own items');
    }

    const updatedItem = item.uncheck(currentUser.id);

    await this.itemRepository.save(updatedItem);

    return updatedItem;
  }
}
