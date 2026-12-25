import type { ICurrentUser, WishlistId } from '@wishlist/common';
import type { Wishlist } from '../../domain/model/wishlist.model';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';

export type RenewPublicWishlistLinkInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
};

/** Replaces the public link of a list. Closing and reopening keeps the same one on purpose, see `Wishlist.makePrivate`. */
@Injectable()
export class RenewPublicWishlistLinkUseCase {
  private readonly logger = getLogger(RenewPublicWishlistLinkUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: RenewPublicWishlistLinkInput): Promise<Wishlist> {
    this.logger.info('Renew public wishlist link request received', { command });
    return await this.transactionManager.runInTransaction(async tx => {
      const wishlist = await this.wishlistRepository.lockByIdOrFail(command.wishlistId, tx);

      if (!wishlist.canBeModifiedBy(command.currentUser)) {
        throw new ForbiddenException('You cannot modify this wishlist');
      }

      const updatedWishlist = wishlist.renewPublicLink();
      await this.wishlistRepository.save(updatedWishlist, tx);

      return updatedWishlist;
    });
  }
}
