import type { UserId, WishlistId } from '@wishlist/common';
import type { WishlistItemRepository } from '../../../item/domain/repository/wishlist-item.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';
import type { WishlistMode } from '../../domain/wishlist-mode.enum';
import type { WishlistOccasion } from '../../domain/wishlist-occasion.enum';

import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';

import { type PublicWishlistItemView, toPublicItemView } from '../public-wishlist-item';

export type GetPublicWishlistInput = {
  token: string;
  /** Undefined for a visitor without an account. */
  viewerId?: UserId;
};

export type PublicWishlistView = {
  title: string;
  description?: string;
  logoUrl?: string;
  occasion?: WishlistOccasion;
  occasionDate?: string;
  mode: WishlistMode;
  ownerNames: string[];
  items: PublicWishlistItemView[];
  managedWishlistId?: WishlistId;
  reservationsHidden: boolean;
};

@Injectable()
export class GetPublicWishlistUseCase {
  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly itemRepository: WishlistItemRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute({ token, viewerId }: GetPublicWishlistInput): Promise<PublicWishlistView> {
    const wishlist = await this.wishlistRepository.findByPublicToken(token);
    if (!wishlist) throw new NotFoundException('Wishlist not found');

    const managerIds = [wishlist.ownerId, ...(wishlist.coOwnerId ? [wishlist.coOwnerId] : [])];
    const [items, managers] = await Promise.all([
      this.itemRepository.findByWishlist(wishlist.id),
      this.userRepository.findByIds(managerIds),
    ]);
    const isManager = viewerId !== undefined && wishlist.isOwnerOrCoOwner(viewerId);

    return {
      title: wishlist.title,
      description: wishlist.description,
      logoUrl: wishlist.logoUrl,
      occasion: wishlist.occasion,
      occasionDate: wishlist.occasionDate,
      mode: wishlist.mode,
      ownerNames: managerIds.flatMap(id => managers.find(manager => manager.id === id)?.firstName ?? []),
      items: items.filter(item => !item.isSuggested).map(item => toPublicItemView({ wishlist, item, viewerId })),
      managedWishlistId: isManager ? wishlist.id : undefined,
      reservationsHidden: wishlist.hidesReservationsFrom(viewerId),
    };
  }
}
