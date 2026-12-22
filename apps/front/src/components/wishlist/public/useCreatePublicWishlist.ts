import type { PublicWishlistForm } from './public-wishlist-draft';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';
import { match } from 'ts-pattern';

import { rejectionMessage, rejectionPattern, useCreatePublicWishlistMutation } from '../../../gql';
import { useToast } from '../../../hooks/useToast';
import { publicWishlistDrafts, toCreatePublicWishlistInput } from './public-wishlist-draft';

/** Creates the list and opens it, ready for its first gift. */
export const useCreatePublicWishlist = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const { mutateAsync, isPending } = useCreatePublicWishlistMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const create = useCallback(
    async (form: PublicWishlistForm) => {
      const res = await mutateAsync({ input: toCreatePublicWishlistInput(form) });
      match(res.createPublicWishlist)
        .with({ __typename: 'Wishlist' }, ({ id }) => {
          publicWishlistDrafts.clear();
          void queryClient.invalidateQueries({ queryKey: ['WishlistListPage'] });
          void navigate({ to: '/wishlists/$wishlistId', params: { wishlistId: id }, replace: true });
        })
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    },
    [mutateAsync, queryClient, navigate, addToast],
  );

  return { create, isPending };
};
