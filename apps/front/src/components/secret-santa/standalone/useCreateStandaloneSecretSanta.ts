import type { SecretSantaForm } from './secret-santa-draft';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { useCreateStandaloneSecretSantaMutation, useSecretSantaListPageQuery } from '../../../gql';
import { useSettle } from '../../../hooks/useSettle';
import { useToast } from '../../../hooks/useToast';
import { secretSantaDrafts, toSecretSantaInput } from './secret-santa-draft';

/** Creates the Secret Santa and opens its page, where its link is. */
export const useCreateStandaloneSecretSanta = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const settle = useSettle();
  const { mutateAsync, isPending } = useCreateStandaloneSecretSantaMutation();

  const create = useCallback(
    async (form: SecretSantaForm) => {
      const created = await settle(mutateAsync({ input: toSecretSantaInput(form) }));
      if (!created) return;

      secretSantaDrafts.clear();
      void queryClient.invalidateQueries({ queryKey: [useSecretSantaListPageQuery.rootKey] });
      void navigate({
        to: '/secret-santas/$eventId',
        params: { eventId: created.eventId },
        search: { created: true },
        replace: true,
      });
    },
    [mutateAsync, queryClient, navigate, addToast],
  );

  return { create, isPending };
};
