import type { Wishlist } from '../domain/model/wishlist.model';

import { match } from 'ts-pattern';

import {
  type Wishlist as GqlWishlist,
  WishlistMode as GqlWishlistMode,
  WishlistOccasion as GqlWishlistOccasion,
} from '../../gql/generated-types';
import { WishlistMode } from '../domain/wishlist-mode.enum';
import { WishlistOccasion } from '../domain/wishlist-occasion.enum';

function toGqlWishlistMode(mode: WishlistMode): GqlWishlistMode {
  return match(mode)
    .with(WishlistMode.SURPRISE, () => GqlWishlistMode.Surprise)
    .with(WishlistMode.SHARED, () => GqlWishlistMode.Shared)
    .exhaustive();
}

function toGqlOccasion(occasion: WishlistOccasion): GqlWishlistOccasion {
  return match(occasion)
    .with(WishlistOccasion.WEDDING, () => GqlWishlistOccasion.Wedding)
    .with(WishlistOccasion.BIRTH, () => GqlWishlistOccasion.Birth)
    .with(WishlistOccasion.BIRTHDAY, () => GqlWishlistOccasion.Birthday)
    .with(WishlistOccasion.HOUSEWARMING, () => GqlWishlistOccasion.Housewarming)
    .with(WishlistOccasion.OTHER, () => GqlWishlistOccasion.Other)
    .exhaustive();
}

function toGqlWishlist(params: { wishlist: Wishlist }): GqlWishlist {
  const { wishlist } = params;

  return {
    __typename: 'Wishlist',
    id: wishlist.id,
    title: wishlist.title,
    description: wishlist.description,
    logoUrl: wishlist.logoUrl,
    ownerId: wishlist.ownerId,
    coOwnerId: wishlist.coOwnerId,
    eventIds: wishlist.eventIds,
    mode: toGqlWishlistMode(wishlist.mode),
    isPublic: wishlist.isPublic,
    publicToken: wishlist.isPublic ? wishlist.publicToken : undefined,
    occasion: wishlist.occasion && toGqlOccasion(wishlist.occasion),
    occasionDate: wishlist.occasionDate,
    createdAt: wishlist.createdAt.toISOString(),
    updatedAt: wishlist.updatedAt.toISOString(),
  };
}

/**
 * Marks a wishlist read from the admin screens, which show every reserver (see `WishlistFieldResolver.items`).
 * A symbol: no GraphQL client can set it.
 */
const ADMIN_VIEW = Symbol('wishlist.adminView');

function toAdminView(wishlist: GqlWishlist): GqlWishlist {
  return Object.assign({ ...wishlist }, { [ADMIN_VIEW]: true });
}

function isAdminView(wishlist: GqlWishlist): boolean {
  return ADMIN_VIEW in wishlist;
}

export const wishlistMapper = {
  toGqlOccasion,
  toGqlWishlistMode,
  toGqlWishlist,
  toAdminView,
  isAdminView,
};
