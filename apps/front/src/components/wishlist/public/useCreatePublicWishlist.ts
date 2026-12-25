import type { PublicWishlistForm } from './public-wishlist-draft';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { useCreatePublicWishlistMutation, useWishlistListPageQuery } from '../../../gql';
import { useSettle } from '../../../hooks/useSettle';
import { useToast } from '../../../hooks/useToast';
import { publicWishlistDrafts, toCreatePublicWishlistInput } from './public-wishlist-draft';

/** Creates the list and opens it, ready for its first gift. */
export const useCreatePublicWishlist = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const settle = useSettle();
  const { mutateAsync, isPending } = useCreatePublicWishlistMutation();

  const create = useCallback(
    async (form: PublicWishlistForm) => {
      const created = await settle(mutateAsync({ input: toCreatePublicWishlistInput(form) }));
      if (!created) return;

      publicWishlistDrafts.clear();
      void queryClient.invalidateQueries({ queryKey: [useWishlistListPageQuery.rootKey] });
      void navigate({ to: '/wishlists/$wishlistId', params: { wishlistId: created.id }, replace: true });
    },
    [mutateAsync, queryClient, navigate, addToast],
  );

  return { create, isPending };
};
