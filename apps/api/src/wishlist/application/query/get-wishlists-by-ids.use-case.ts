import type { WishlistRepository } from '../../domain/wishlist.repository';

import { type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { Wishlist } from '../../domain/wishlist.model';

export type GetWishlistsByIdsInput = {
  currentUser: ICurrentUser;
  wishlistIds: WishlistId[];
};

@Injectable()
export class GetWishlistsByIdsUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: GetWishlistsByIdsInput): Promise<Wishlist[]> {
    if (input.currentUser.isAdmin) {
      return this.wishlistRepository.findByIds(input.wishlistIds);
    }

    const accesses = await Promise.all(
      input.wishlistIds.map(wishlistId =>
        this.wishlistRepository.hasAccess({ wishlistId, userId: input.currentUser.id }),
      ),
    );
    const wishlistIds = input.wishlistIds.filter((_, index) => accesses[index]);

    return this.wishlistRepository.findByIds(wishlistIds);
  }
}
