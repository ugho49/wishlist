import type { EventId, SecretSantaId } from '@wishlist/common';
import type { SecretSantaSettings } from '../secret-santa-settings';

import { useNavigate } from '@tanstack/react-router';

import { useUpdateEventMutation } from '../../../gql';
import { useSettle } from '../../../hooks/useSettle';
import { useSecretSantaActions } from '../useSecretSantaActions';

type StandaloneSettings = SecretSantaSettings & { title: string; eventDate: string; icon?: string };

/** A Secret Santa made on its own is alone in its event: its name and its day are its settings too. */
export const useStandaloneSecretSantaActions = (eventId: EventId, secretSantaId: SecretSantaId) => {
  const navigate = useNavigate();
  const settle = useSettle();
  const actions = useSecretSantaActions(eventId, secretSantaId);
  const { mutateAsync: updateEvent, isPending: isUpdatingEvent } = useUpdateEventMutation();

  return {
    ...actions,
    isPending: actions.isPending || isUpdatingEvent,

    remove: async () => {
      const removed = await actions.remove();
      if (removed) void navigate({ to: '/secret-santas', replace: true });
      return removed;
    },

    updateSettings: async ({ title, eventDate, icon, budget, description }: StandaloneSettings) => {
      const updated = await settle(updateEvent({ id: eventId, input: { title, eventDate, icon } }));
      return updated ? actions.update({ budget, description }) : false;
    },
  };
};

export type StandaloneSecretSantaActions = ReturnType<typeof useStandaloneSecretSantaActions>;
