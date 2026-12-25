import type { SecretSantaForm } from './secret-santa-draft';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';
import { match } from 'ts-pattern';

import { rejectionMessage, rejectionPattern, useCreateStandaloneSecretSantaMutation } from '../../../gql';
import { useToast } from '../../../hooks/useToast';
import { secretSantaDrafts, toSecretSantaInput } from './secret-santa-draft';

/** Creates the Secret Santa and opens its page, where its link is. */
export const useCreateStandaloneSecretSanta = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const { mutateAsync, isPending } = useCreateStandaloneSecretSantaMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const create = useCallback(
    async (form: SecretSantaForm) => {
      const res = await mutateAsync({ input: toSecretSantaInput(form) });
      match(res.createStandaloneSecretSanta)
        .with({ __typename: 'SecretSanta' }, ({ eventId }) => {
          secretSantaDrafts.clear();
          void queryClient.invalidateQueries({ queryKey: ['SecretSantaListPage'] });
          void navigate({
            to: '/secret-santas/$eventId',
            params: { eventId },
            search: { created: true },
            replace: true,
          });
        })
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    },
    [mutateAsync, queryClient, navigate, addToast],
  );

  return { create, isPending };
};
