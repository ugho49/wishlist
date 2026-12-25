import type { ICurrentUser, WishlistId } from '@wishlist/common';
import type { Wishlist } from '../../domain/wishlist.model';
import type { WishlistRepository } from '../../domain/wishlist.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

export type RenewPublicWishlistLinkInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
};

/** Replaces the public link of a list. Closing and reopening keeps the same one on purpose, see `Wishlist.makePrivate`. */
@Injectable()
export class RenewPublicWishlistLinkUseCase {
  private readonly logger = getLogger(RenewPublicWishlistLinkUseCase.name);

  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(command: RenewPublicWishlistLinkInput): Promise<Wishlist> {
    this.logger.info('Renew public wishlist link request received', { command });
    const wishlist = await this.wishlistRepository.findByIdOrFail(command.wishlistId);

    if (!wishlist.canBeModifiedBy(command.currentUser)) {
      throw new ForbiddenException('You cannot modify this wishlist');
    }

    const updatedWishlist = wishlist.renewPublicLink();
    await this.wishlistRepository.save(updatedWishlist);

    return updatedWishlist;
  }
}
