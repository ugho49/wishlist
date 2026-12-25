import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { Wishlist } from '../../domain/model/wishlist.model';

export type GetWishlistsByIdsInput = {
  currentUser: ICurrentUser;
  wishlistIds: WishlistId[];
};

@Injectable()
export class GetWishlistsByIdsUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  execute({ currentUser, wishlistIds }: GetWishlistsByIdsInput): Promise<Wishlist[]> {
    return currentUser.isAdmin
      ? this.wishlistRepository.findByIds(wishlistIds)
      : this.wishlistRepository.findAccessibleByIds({ wishlistIds, userId: currentUser.id });
  }
}
