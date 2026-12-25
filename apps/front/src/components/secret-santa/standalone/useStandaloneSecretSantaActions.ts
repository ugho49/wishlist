import type { EventId, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaForm } from './secret-santa-draft';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { match, P } from 'ts-pattern';

import {
  BusinessRuleCode,
  type RejectionTypename,
  rejectionMessage,
  rejectionPattern,
  useCancelSecretSantaMutation,
  useDeleteSecretSantaMutation,
  useDeleteSecretSantaUserMutation,
  useInviteSecretSantaParticipantsMutation,
  useStartSecretSantaMutation,
  useUpdateEventMutation,
  useUpdateSecretSantaMutation,
  useUpdateSecretSantaUserMutation,
} from '../../../gql';
import { useToast } from '../../../hooks/useToast';
import { toParticipants } from './secret-santa-draft';

type Result = { __typename: string };

type SettingsInput = {
  title: string;
  eventDate: string;
  icon?: string;
  budget?: number;
  description?: string;
};

/**
 * What the organizer can do on a Secret Santa made on its own. Every action refreshes the page, says how it went in a
 * toast, and answers whether it worked (to close a dialog, for instance).
 */
export const useStandaloneSecretSantaActions = (eventId: EventId, secretSantaId: SecretSantaId) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const onError = () => addToast({ message: "Une erreur s'est produite", variant: 'error' });
  const start = useStartSecretSantaMutation({ onError });
  const cancel = useCancelSecretSantaMutation({ onError });
  const remove = useDeleteSecretSantaMutation({ onError });
  const removeUser = useDeleteSecretSantaUserMutation({ onError });
  const updateUser = useUpdateSecretSantaUserMutation({ onError });
  const invite = useInviteSecretSantaParticipantsMutation({ onError });
  const updateEvent = useUpdateEventMutation({ onError });
  const updateSecretSanta = useUpdateSecretSantaMutation({ onError });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['StandaloneSecretSantaPage', { eventId }] }),
      queryClient.invalidateQueries({ queryKey: ['GetMySecretSantaDraw', { eventId }] }),
      queryClient.invalidateQueries({ queryKey: ['SecretSantaListPage'] }),
    ]);

  const settle = async (result: Result, successMessage: string): Promise<boolean> => {
    const error = match(result)
      .with(
        { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.SecretSantaAlreadyStarted },
        () => 'Le tirage est déjà fait : annulez-le pour changer les participants',
      )
      .with({ __typename: 'ValidationRejection', errors: P.array({ message: P.string }) }, ({ errors }) =>
        errors.map(({ message }) => message).join(', '),
      )
      .with(rejectionPattern, rejection => rejectionMessage(rejection as { __typename: RejectionTypename }))
      .otherwise(() => undefined);

    addToast(
      error === undefined ? { message: successMessage, variant: 'success' } : { message: error, variant: 'error' },
    );
    if (error === undefined) await refresh();
    return error === undefined;
  };

  return {
    isPending: [start, cancel, remove, removeUser, updateUser, invite, updateEvent, updateSecretSanta].some(
      mutation => mutation.isPending,
    ),

    start: async () => {
      const res = await start.mutateAsync({ id: secretSantaId });
      return settle(res.startSecretSanta, 'Le tirage est fait, chacun a reçu un message 🎉');
    },

    cancel: async () => {
      const res = await cancel.mutateAsync({ id: secretSantaId });
      return settle(res.cancelSecretSanta, 'Le tirage a été annulé');
    },

    remove: async () => {
      const res = await remove.mutateAsync({ id: secretSantaId });
      match(res.deleteSecretSanta)
        .with({ __typename: 'VoidOutput' }, () => {
          addToast({ message: 'Le Secret Santa a été supprimé', variant: 'success' });
          void queryClient.invalidateQueries({ queryKey: ['SecretSantaListPage'] });
          void navigate({ to: '/secret-santas', replace: true });
        })
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    },

    removeParticipant: async (secretSantaUserId: SecretSantaUserId) => {
      const res = await removeUser.mutateAsync({ id: secretSantaId, secretSantaUserId });
      return settle(res.deleteSecretSantaUser, 'Participant retiré');
    },

    setExclusions: async (secretSantaUserId: SecretSantaUserId, exclusions: SecretSantaUserId[]) => {
      const res = await updateUser.mutateAsync({ id: secretSantaId, secretSantaUserId, input: { exclusions } });
      return settle(res.updateSecretSantaUser, 'Exclusions enregistrées');
    },

    invite: async (rows: SecretSantaForm['participants']) => {
      const participants = toParticipants(rows);
      const res = await invite.mutateAsync({ id: secretSantaId, participants });
      return settle(
        res.inviteSecretSantaParticipants,
        participants.length > 1 ? 'Participants ajoutés' : 'Participant ajouté',
      );
    },

    updateSettings: async ({ title, eventDate, icon, budget, description }: SettingsInput) => {
      const eventRes = await updateEvent.mutateAsync({ id: eventId, input: { title, eventDate, icon } });
      if (eventRes.updateEvent.__typename !== 'VoidOutput') return settle(eventRes.updateEvent, '');

      const res = await updateSecretSanta.mutateAsync({ id: secretSantaId, input: { budget, description } });
      return settle(res.updateSecretSanta, 'Modifications enregistrées');
    },
  };
};

export type StandaloneSecretSantaActions = ReturnType<typeof useStandaloneSecretSantaActions>;
