import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';

export type RemoveCoOwnerInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
};

@Injectable()
export class RemoveCoOwnerUseCase {
  private readonly logger = getLogger(RemoveCoOwnerUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: RemoveCoOwnerInput): Promise<void> {
    this.logger.info('Remove co-owner request received', { command });
    await this.transactionManager.runInTransaction(async tx => {
      const wishlist = await this.wishlistRepository.lockByIdOrFail(command.wishlistId, tx);

      if (!wishlist.canRemoveCoOwner(command.currentUser)) {
        throw new ForbiddenException('Only the owner can remove the co-owner');
      }

      const updatedWishlist = wishlist.removeCoOwner();

      this.logger.info('Saving wishlist...', { wishlistId: updatedWishlist.id, updatedFields: ['coOwner'] });
      await this.wishlistRepository.save(updatedWishlist, tx);
    });
  }
}
