import type { ItemId, UserId } from '@wishlist/common';
import type { WishlistItem } from '../../item/domain/wishlist-item.model';
import type { Wishlist } from '../domain/wishlist.model';

/** What the public link shows of an item: never who reserved it. */
export type PublicWishlistItemView = {
  id: ItemId;
  name: string;
  description?: string;
  url?: string;
  pictureUrl?: string;
  score?: number;
  isReserved: boolean;
  isReservedByMe: boolean;
};

export function toPublicItemView(params: {
  wishlist: Wishlist;
  item: WishlistItem;
  viewerId?: UserId;
}): PublicWishlistItemView {
  const { wishlist, item, viewerId } = params;
  const reservationsHidden = viewerId !== undefined && wishlist.isSurpriseFor(viewerId);

  return {
    id: item.id,
    name: item.name,
    description: item.description,
    url: item.url,
    pictureUrl: item.imageUrl,
    score: item.score,
    isReserved: !reservationsHidden && item.isTakenBySomeone(),
    isReservedByMe: !reservationsHidden && viewerId !== undefined && item.isTakenBy(viewerId),
  };
}
