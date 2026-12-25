import type { ItemId } from '@wishlist/common';
import type { PublicWishlistQuery } from '../../../gql';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import { match } from 'ts-pattern';

import {
  BusinessRuleCode,
  rejectionMessage,
  rejectionPattern,
  usePublicWishlistQuery,
  useReservedItemsListPageQuery,
  useSetPublicItemReservationMutation,
} from '../../../gql';
import { useToast } from '../../../hooks/useToast';

export const usePublicItemReservation = (token: string) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [pendingItemId, setPendingItemId] = useState<ItemId>();
  const { mutateAsync } = useSetPublicItemReservationMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
    onSettled: () => setPendingItemId(undefined),
  });

  const setReservation = useCallback(
    async (itemId: ItemId, reserved: boolean) => {
      const queryKey = usePublicWishlistQuery.getKey({ token });
      setPendingItemId(itemId);
      const res = await mutateAsync({ token, itemId, reserved });

      match(res.setPublicItemReservation)
        .with({ __typename: 'PublicWishlistItem' }, updated => {
          // In place, so that the card does not jump to another spot under the finger
          queryClient.setQueryData<PublicWishlistQuery>(queryKey, current =>
            current?.publicWishlist.__typename === 'PublicWishlist'
              ? {
                  publicWishlist: {
                    ...current.publicWishlist,
                    items: current.publicWishlist.items.map(item => (item.id === itemId ? updated : item)),
                  },
                }
              : current,
          );
          void queryClient.invalidateQueries({ queryKey: [useReservedItemsListPageQuery.rootKey] });
          addToast({
            message: reserved ? "C'est noté, ce cadeau est pour vous 🎁" : 'Le cadeau est à nouveau disponible',
            variant: reserved ? 'success' : 'info',
          });
        })
        .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.ItemAlreadyReserved }, () => {
          void queryClient.invalidateQueries({ queryKey });
          addToast({ message: "Trop tard, quelqu'un vient de réserver ce cadeau", variant: 'warning' });
        })
        .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.EmailNotVerified }, rejection => {
          addToast({ message: rejectionMessage(rejection), variant: 'info' });
          const listUrl = `/lists/${token}`;
          void navigate({
            to: '/verify-email',
            search: { redirectUrl: `${listUrl}?reserve=${itemId}`, laterUrl: listUrl },
          });
        })
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    },
    [token, mutateAsync, queryClient, navigate, addToast],
  );

  return { setReservation, pendingItemId };
};
