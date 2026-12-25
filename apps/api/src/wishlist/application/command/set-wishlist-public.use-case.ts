import type { ICurrentUser, WishlistId } from '@wishlist/common';
import type { Wishlist } from '../../domain/model/wishlist.model';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';

export type SetWishlistPublicInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  isPublic: boolean;
};

@Injectable()
export class SetWishlistPublicUseCase {
  private readonly logger = getLogger(SetWishlistPublicUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: SetWishlistPublicInput): Promise<Wishlist> {
    this.logger.info('Set wishlist public request received', { command });
    return await this.transactionManager.runInTransaction(async tx => {
      const wishlist = await this.wishlistRepository.lockByIdOrFail(command.wishlistId, tx);

      if (!wishlist.canBeModifiedBy(command.currentUser)) {
        throw new ForbiddenException('You cannot modify this wishlist');
      }

      if (wishlist.isPublic === command.isPublic) return wishlist;

      const updatedWishlist = command.isPublic ? wishlist.makePublic() : wishlist.makePrivate();
      await this.wishlistRepository.save(updatedWishlist, tx);

      return updatedWishlist;
    });
  }
}
