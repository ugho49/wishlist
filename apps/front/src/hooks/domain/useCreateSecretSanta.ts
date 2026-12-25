import type { EventId } from '@wishlist/common';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useCreateSecretSantaMutation, useEventPageGetEventQuery, useGetSecretSantaForEventQuery } from '../../gql';
import { useSettle } from '../useSettle';

export type CreateSecretSantaInput = {
  budget?: number;
  description?: string;
};

export const useCreateSecretSanta = (eventId: EventId) => {
  const queryClient = useQueryClient();
  const settle = useSettle();
  const { mutateAsync, isPending } = useCreateSecretSantaMutation();

  const createSecretSanta = useCallback(
    async (input: CreateSecretSantaInput): Promise<boolean> => {
      const created = await settle(
        mutateAsync({ input: { eventId, budget: input.budget, description: input.description } }),
        { success: 'Secret Santa créé avec succès' },
      );
      if (!created) return false;

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: useGetSecretSantaForEventQuery.getKey({ eventId }) }),
        queryClient.invalidateQueries({ queryKey: useEventPageGetEventQuery.getKey({ eventId }) }),
      ]);
      return true;
    },
    [mutateAsync, eventId, settle, queryClient],
  );

  return { createSecretSanta, loading: isPending };
};
