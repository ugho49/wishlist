import type { WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';

import { type ICurrentUser, type ItemId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';

export type DeleteItemInput = {
  currentUser: ICurrentUser;
  itemId: ItemId;
};

@Injectable()
export class DeleteItemUseCase {
  private readonly logger = getLogger(DeleteItemUseCase.name);

  constructor(
    private readonly itemRepository: WishlistItemRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: DeleteItemInput): Promise<void> {
    this.logger.info('Delete item request received', { command });
    const item = await this.itemRepository.findByIdOrFail(command.itemId);
    const hasAccess = await this.wishlistRepository.hasAccess({
      wishlistId: item.wishlistId,
      userId: command.currentUser.id,
    });

    if (!hasAccess) {
      throw new ForbiddenException('You cannot delete this item, you are not the owner of the list or a participant');
    }

    const wishlist = await this.wishlistRepository.findByIdOrFail(item.wishlistId);
    const isOwnerOrCoOwnerOfList = wishlist.isOwnerOrCoOwner(command.currentUser.id);

    await this.transactionManager.runInTransaction(async tx => {
      const current = await this.itemRepository.lockByIdOrFail(item.id, tx);

      if (current.isSuggested && wishlist.isSurpriseFor(command.currentUser.id)) {
        // Same answer as for an item that is gone: a reserved item deleted by its owner becomes a hidden suggestion.
        throw new NotFoundException('Item not found');
      }

      if (current.isSuggested && current.isTakenBySomeone() && !current.isTakenBy(command.currentUser.id)) {
        throw new BusinessRuleException('ITEM_ALREADY_RESERVED', 'You cannot delete this item, is already taken');
      }

      if (!current.isSuggested && !isOwnerOrCoOwnerOfList) {
        throw new ForbiddenException('You cannot delete this item, only the creator of the list can');
      }

      if (!current.isSuggested && current.isTakenBySomeone()) {
        const updatedItem = current.convertToSuggested();
        await this.itemRepository.save(updatedItem, tx);
        return;
      }

      this.logger.info('Deleting item...', { itemId: item.id });
      await this.itemRepository.delete(item.id, tx);
    });
  }
}
