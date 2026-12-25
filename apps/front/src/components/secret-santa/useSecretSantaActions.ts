import type { AttendeeId, EventId, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaSettings } from './secret-santa-settings';

import { useQueryClient } from '@tanstack/react-query';

import {
  useAddSecretSantaUsersMutation,
  useCancelSecretSantaMutation,
  useDeleteSecretSantaMutation,
  useDeleteSecretSantaUserMutation,
  useEventPageGetEventQuery,
  useGetMySecretSantaDrawQuery,
  useGetSecretSantaForEventQuery,
  useInviteSecretSantaParticipantsMutation,
  useSecretSantaListPageQuery,
  useSetSecretSantaJoinLinkMutation,
  useStandaloneSecretSantaPageQuery,
  useStartSecretSantaMutation,
  useUpdateSecretSantaMutation,
  useUpdateSecretSantaUserMutation,
} from '../../gql';
import { useSettle } from '../../hooks/useSettle';

/**
 * What an organizer can do on a Secret Santa, in an event, on its own or from the admin. Every action says how it
 * went in a toast and answers whether it worked, once the page shows the change.
 */
export const useSecretSantaActions = (eventId: EventId, secretSantaId: SecretSantaId) => {
  const queryClient = useQueryClient();
  const settle = useSettle();

  const refreshLists = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: useGetSecretSantaForEventQuery.getKey({ eventId }) }),
      queryClient.invalidateQueries({ queryKey: useEventPageGetEventQuery.getKey({ eventId }) }),
      queryClient.invalidateQueries({ queryKey: useGetMySecretSantaDrawQuery.getKey({ eventId }) }),
      queryClient.invalidateQueries({ queryKey: [useSecretSantaListPageQuery.rootKey] }),
    ]);
  const refresh = () =>
    Promise.all([
      refreshLists(),
      queryClient.invalidateQueries({ queryKey: useStandaloneSecretSantaPageQuery.getKey({ eventId }) }),
    ]);

  // A mutation stays pending until the page is fresh: nothing can be pressed on what was true before
  const start = useStartSecretSantaMutation({ onSuccess: refresh });
  const cancel = useCancelSecretSantaMutation({ onSuccess: refresh });
  const update = useUpdateSecretSantaMutation({ onSuccess: refresh });
  const addAttendees = useAddSecretSantaUsersMutation({ onSuccess: refresh });
  const invite = useInviteSecretSantaParticipantsMutation({ onSuccess: refresh });
  const setLink = useSetSecretSantaJoinLinkMutation({ onSuccess: refresh });
  const removeUser = useDeleteSecretSantaUserMutation({ onSuccess: refresh });
  const updateUser = useUpdateSecretSantaUserMutation({ onSuccess: refresh });
  // The page of a Secret Santa made on its own is left as is: it goes away with it
  const remove = useDeleteSecretSantaMutation({ onSuccess: refreshLists });

  return {
    isPending: [start, cancel, update, addAttendees, invite, setLink, removeUser, updateUser, remove].some(
      mutation => mutation.isPending,
    ),

    start: async () =>
      Boolean(
        await settle(start.mutateAsync({ id: secretSantaId }), {
          success: 'Le tirage est fait, chacun a reçu un message 🎉',
        }),
      ),

    cancel: async () =>
      Boolean(await settle(cancel.mutateAsync({ id: secretSantaId }), { success: 'Le tirage a été annulé' })),

    update: async (settings: SecretSantaSettings) =>
      Boolean(
        await settle(update.mutateAsync({ id: secretSantaId, input: settings }), {
          success: 'Modifications enregistrées',
        }),
      ),

    remove: async () =>
      Boolean(await settle(remove.mutateAsync({ id: secretSantaId }), { success: 'Le Secret Santa a été supprimé' })),

    addAttendees: async (attendeeIds: AttendeeId[]) =>
      Boolean(
        await settle(addAttendees.mutateAsync({ id: secretSantaId, input: { attendeeIds } }), {
          success: attendeeIds.length > 1 ? 'Participants ajoutés' : 'Participant ajouté',
        }),
      ),

    invite: async (participants: { email: string; name?: string }[]) =>
      Boolean(
        await settle(invite.mutateAsync({ id: secretSantaId, participants }), {
          success: participants.length > 1 ? 'Participants ajoutés' : 'Participant ajouté',
        }),
      ),

    setJoinLink: async (isOpen: boolean) =>
      Boolean(
        await settle(setLink.mutateAsync({ id: secretSantaId, isOpen }), {
          success: isOpen ? 'Le nouveau lien est prêt' : 'Le lien est fermé',
        }),
      ),

    removeParticipant: async (secretSantaUserId: SecretSantaUserId) =>
      Boolean(
        await settle(removeUser.mutateAsync({ id: secretSantaId, secretSantaUserId }), {
          success: 'Participant retiré',
        }),
      ),

    setExclusions: async (secretSantaUserId: SecretSantaUserId, exclusions: SecretSantaUserId[]) =>
      Boolean(
        await settle(updateUser.mutateAsync({ id: secretSantaId, secretSantaUserId, input: { exclusions } }), {
          success: 'Exclusions enregistrées',
        }),
      ),
  };
};

export type SecretSantaActions = ReturnType<typeof useSecretSantaActions>;
