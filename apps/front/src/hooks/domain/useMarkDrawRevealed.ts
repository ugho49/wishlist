import type { EventId } from '@wishlist/common';
import type { GetMySecretSantaDrawQuery } from '../../gql';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { match } from 'ts-pattern';

import { rejectionMessage, rejectionPattern, useRevealMySecretSantaDrawMutation } from '../../gql';
import { useToast } from '../useToast';

/** Remembers that the draw was seen, right away in the cached one. */
export function useMarkDrawRevealed(eventId: EventId): () => void {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  // The name was read all the same: it stays on screen, and the next visit plays the reveal again
  const { mutate } = useRevealMySecretSantaDrawMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const markRevealed = useCallback(() => {
    // A refetch started before would say it is not revealed yet
    void queryClient.cancelQueries({ queryKey: ['GetMySecretSantaDraw', { eventId }] });
    queryClient.setQueryData<GetMySecretSantaDrawQuery>(['GetMySecretSantaDraw', { eventId }], current => {
      if (current?.mySecretSantaDraw?.__typename !== 'MySecretSantaDraw') return current;
      return {
        ...current,
        mySecretSantaDraw: { ...current.mySecretSantaDraw, revealed: true },
      };
    });

    mutate(
      { eventId },
      {
        onSuccess: res => {
          match(res.revealMySecretSantaDraw)
            .with({ __typename: 'VoidOutput' }, () => undefined)
            .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
            .exhaustive();
        },
      },
    );
  }, [addToast, eventId, mutate, queryClient]);

  return markRevealed;
}
