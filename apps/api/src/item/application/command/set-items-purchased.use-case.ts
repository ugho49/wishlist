import type { WishlistItem } from '../../domain/model/wishlist-item.model';
import type { WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';

import { type ICurrentUser, type ItemId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';

export type SetItemsPurchasedInput = {
  currentUser: ICurrentUser;
  itemIds: ItemId[];
  purchased: boolean;
};

export type ItemPurchaseState = {
  itemId: ItemId;
  purchasedAt?: Date;
};

export type SetItemsPurchasedOutput = {
  items: ItemPurchaseState[];
};

@Injectable()
export class SetItemsPurchasedUseCase {
  private readonly logger = getLogger(SetItemsPurchasedUseCase.name);

  constructor(
    private readonly itemRepository: WishlistItemRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  execute(input: SetItemsPurchasedInput): Promise<SetItemsPurchasedOutput> {
    const userId = input.currentUser.id;
    const itemIds = [...new Set(input.itemIds)];
    this.logger.info('Set items purchased request received', { userId, itemIds, purchased: input.purchased });

    return this.transactionManager.runInTransaction(async tx => {
      const reservedItems = new Map<ItemId, WishlistItem>();

      // Always locked in the same order, so that two requests never wait for each other
      for (const itemId of itemIds.toSorted()) {
        const item = await this.itemRepository.lockByIdOrFail(itemId, tx);
        // All or nothing: an unknown gift, or one the user did not reserve, stays hidden behind a 404.
        if (!item.isTakenBy(userId)) throw new NotFoundException('Item not found');
        reservedItems.set(itemId, item);
      }

      for (const [itemId, item] of reservedItems) {
        const updated = input.purchased ? item.markAsPurchasedBy(userId) : item.unmarkAsPurchasedBy(userId);
        if (updated === item) continue;
        await this.itemRepository.saveReservation({ item: updated, userId }, tx);
        reservedItems.set(itemId, updated);
      }

      return {
        items: itemIds.map(itemId => ({ itemId, purchasedAt: reservedItems.get(itemId)?.purchasedAtBy(userId) })),
      };
    });
  }
}
