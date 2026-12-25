import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';
import { WishlistOccasion } from '../../domain/wishlist-occasion.enum';

export type UpdateWishlistInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  updateWishlist: {
    title?: string;
    /** Null removes the fields below, undefined leaves them as they are. */
    description?: string | null;
    occasion?: WishlistOccasion | null;
    occasionDate?: string | null;
  };
};

@Injectable()
export class UpdateWishlistUseCase {
  private readonly logger = getLogger(UpdateWishlistUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: UpdateWishlistInput): Promise<void> {
    this.logger.info('Update wishlist request received', { command });
    await this.transactionManager.runInTransaction(async tx => {
      const wishlist = await this.wishlistRepository.lockByIdOrFail(command.wishlistId, tx);

      if (!wishlist.canBeModifiedBy(command.currentUser)) {
        throw new ForbiddenException('You cannot modify this wishlist');
      }

      const { title, description, occasion, occasionDate } = command.updateWishlist;
      const updatedWishlist = wishlist.update({ title, description }).updateOccasion({ occasion, occasionDate });

      this.logger.info('Saving wishlist...', {
        wishlistId: updatedWishlist.id,
        updatedFields: ['title', 'description', 'occasion', 'occasionDate'],
      });
      await this.wishlistRepository.save(updatedWishlist, tx);
    });
  }
}
