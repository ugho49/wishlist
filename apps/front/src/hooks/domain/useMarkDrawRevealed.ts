import type { EventId } from '@wishlist/common';
import type { GetMySecretSantaDrawQuery } from '../../gql';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useGetMySecretSantaDrawQuery, useRevealMySecretSantaDrawMutation } from '../../gql';
import { useSettle } from '../useSettle';

/** Remembers that the draw was seen, right away in the cached one. */
export function useMarkDrawRevealed(eventId: EventId): () => void {
  const queryClient = useQueryClient();
  const settle = useSettle();

  // The name was read all the same: it stays on screen, and the next visit plays the reveal again
  const { mutateAsync } = useRevealMySecretSantaDrawMutation();

  const markRevealed = useCallback(() => {
    // A refetch started before would say it is not revealed yet
    void queryClient.cancelQueries({ queryKey: useGetMySecretSantaDrawQuery.getKey({ eventId }) });
    queryClient.setQueryData<GetMySecretSantaDrawQuery>(useGetMySecretSantaDrawQuery.getKey({ eventId }), current => {
      if (current?.mySecretSantaDraw?.__typename !== 'MySecretSantaDraw') return current;
      return {
        ...current,
        mySecretSantaDraw: { ...current.mySecretSantaDraw, revealed: true },
      };
    });

    void settle(mutateAsync({ eventId }));
  }, [settle, eventId, mutateAsync, queryClient]);

  return markRevealed;
}
