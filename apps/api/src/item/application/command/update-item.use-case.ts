import type { WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';

import { type ICurrentUser, type ItemId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';
import { TidyURL } from 'tidy-url';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';

export type UpdateItemInput = {
  currentUser: ICurrentUser;
  itemId: ItemId;
  updateItem: {
    name?: string;
    description?: string;
    score?: number;
    url?: string;
    pictureUrl?: string;
  };
};

@Injectable()
export class UpdateItemUseCase {
  private readonly logger = getLogger(UpdateItemUseCase.name);

  constructor(
    private readonly itemRepository: WishlistItemRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: UpdateItemInput): Promise<void> {
    this.logger.info('Update item request received', { command });
    const item = await this.itemRepository.findByIdOrFail(command.itemId);
    const hasAccess = await this.wishlistRepository.hasAccess({
      wishlistId: item.wishlistId,
      userId: command.currentUser.id,
    });

    if (!hasAccess) {
      throw new ForbiddenException('You cannot update this item, you are not the owner of the list or a participant');
    }

    const wishlist = await this.wishlistRepository.findByIdOrFail(item.wishlistId);
    const isOwnerOrCoOwnerOfList = wishlist.isOwnerOrCoOwner(command.currentUser.id);

    await this.transactionManager.runInTransaction(async tx => {
      const current = await this.itemRepository.lockByIdOrFail(item.id, tx);

      if (current.isSuggested && wishlist.isSurpriseFor(command.currentUser.id)) {
        throw new NotFoundException('Item not found');
      }

      if (current.isSuggested && current.isTakenBySomeone() && !current.isTakenBy(command.currentUser.id)) {
        throw new BusinessRuleException(
          'ITEM_ALREADY_RESERVED',
          'You cannot update this item, is already take by someone else',
        );
      }

      if (!current.isSuggested && !isOwnerOrCoOwnerOfList) {
        throw new ForbiddenException('You cannot update this item, only the creator of the list can');
      }

      const updatedItem = current.update({
        name: command.updateItem.name,
        description: command.updateItem.description,
        url: command.updateItem.url ? TidyURL.clean(command.updateItem.url).url : undefined,
        imageUrl: command.updateItem.pictureUrl,
        score: command.updateItem.score,
      });

      this.logger.info('Saving item...', { itemId: item.id, updatedItem });
      await this.itemRepository.save(updatedItem, tx);
    });
  }
}
