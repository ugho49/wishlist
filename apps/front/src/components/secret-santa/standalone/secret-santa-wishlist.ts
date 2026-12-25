import type { UserId, WishlistId } from '@wishlist/common';
import type { StandaloneSecretSantaPageQuery } from '../../../gql';

import { WishlistMode } from '../../../gql';

/** A list of a participant, as the page of the Secret Santa loads it. */
export type SecretSantaWishlist = Extract<
  StandaloneSecretSantaPageQuery['event'],
  { __typename: 'Event' }
>['wishlists'][number];

/** Every participant has a list, often still empty: this gives it once there is something to pick from. */
export const findFilledWishlist = (wishlists: SecretSantaWishlist[], userId?: UserId) =>
  wishlists.find(({ owner, items }) => owner.id === userId && items.length > 0);

/** The list a participant has for themselves; a shared one is made for someone else. */
export const findOwnWishlistId = (wishlists: SecretSantaWishlist[], userId?: UserId): WishlistId | undefined =>
  wishlists.find(({ owner, mode }) => owner.id === userId && mode === WishlistMode.Surprise)?.id;
