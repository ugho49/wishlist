import type { EventId, UserId, WishlistId } from '@wishlist/common';
import type { SecretSantaWishlist } from './secret-santa-wishlist';

import { useQuery } from '@tanstack/react-query';

import {
  OpenMySecretSantaWishlistDocument,
  type OpenMySecretSantaWishlistMutation,
  type OpenMySecretSantaWishlistMutationVariables,
} from '../../../gql';
import { fetchGql } from '../../../gql/fetcher';
import { findOwnWishlistId } from './secret-santa-wishlist';

export const MY_SECRET_SANTA_WISHLIST_KEY = 'OpenMySecretSantaWishlist';

type UseMySecretSantaWishlistParams = {
  eventId: EventId;
  wishlists: SecretSantaWishlist[];
  currentUserId?: UserId;
  /** False for someone who does not take part, or once it is over: nothing to create then. */
  canOpen: boolean;
};

/**
 * The list of the current user in a Secret Santa made on its own. Nobody has to create it: the API makes it the first
 * time and gives the same one afterwards, so this mutation is safe to run as a query.
 */
export const useMySecretSantaWishlist = ({
  eventId,
  wishlists,
  currentUserId,
  canOpen,
}: UseMySecretSantaWishlistParams): WishlistId | undefined => {
  const existingId = findOwnWishlistId(wishlists, currentUserId);
  const { data } = useQuery({
    queryKey: [MY_SECRET_SANTA_WISHLIST_KEY, { eventId }],
    queryFn: fetchGql<OpenMySecretSantaWishlistMutation, OpenMySecretSantaWishlistMutationVariables>(
      OpenMySecretSantaWishlistDocument,
      { eventId },
    ),
    enabled: canOpen && existingId === undefined,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const opened = data?.openMySecretSantaWishlist;

  return existingId ?? (opened?.__typename === 'Wishlist' ? opened.id : undefined);
};
