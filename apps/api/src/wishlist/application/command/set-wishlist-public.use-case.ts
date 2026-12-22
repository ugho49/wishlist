import type { ICurrentUser, WishlistId } from '@wishlist/common';
import type { Wishlist } from '../../domain/wishlist.model';
import type { WishlistRepository } from '../../domain/wishlist.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

export type SetWishlistPublicInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  isPublic: boolean;
};

@Injectable()
export class SetWishlistPublicUseCase {
  private readonly logger = getLogger(SetWishlistPublicUseCase.name);

  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(command: SetWishlistPublicInput): Promise<Wishlist> {
    this.logger.info('Set wishlist public request received', { command });
    const wishlist = await this.wishlistRepository.findByIdOrFail(command.wishlistId);

    if (!wishlist.canBeModifiedBy(command.currentUser)) {
      throw new ForbiddenException('You cannot modify this wishlist');
    }

    if (wishlist.isPublic === command.isPublic) return wishlist;

    const updatedWishlist = command.isPublic ? wishlist.makePublic() : wishlist.makePrivate();
    await this.wishlistRepository.save(updatedWishlist);

    return updatedWishlist;
  }
}
