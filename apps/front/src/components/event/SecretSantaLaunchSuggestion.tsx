import type { EventId } from '@wishlist/common';

import { useNavigate } from '@tanstack/react-router';
import { Settings, TreePine } from 'lucide-react';

import { TabValues } from '../../routes/_authenticated/_with-layout/events/$eventId/edit';
import { SecretSantaRow, SecretSantaRowActions, SecretSantaRowButton, SecretSantaRowLead } from './SecretSantaHeroRow';

const participantsLabel = (count: number) => {
  if (count === 0) return "Aucun participant pour l'instant : ajoutez-les puis lancez le tirage.";
  return `${count} participant${count > 1 ? 's' : ''} pour l'instant : vérifiez la liste puis lancez le tirage.`;
};

type SecretSantaLaunchSuggestionProps = {
  eventId: EventId;
  participantsCount: number;
};

export const SecretSantaLaunchSuggestion = ({ eventId, participantsCount }: SecretSantaLaunchSuggestionProps) => {
  const navigate = useNavigate();

  return (
    <SecretSantaRow aria-label="Lancer le Secret Santa">
      <SecretSantaRowLead
        visual={<TreePine />}
        withGiftBadge={false}
        eyebrow="Secret Santa · à lancer"
        title="Lancez le tirage au sort !"
        subtitle={participantsLabel(participantsCount)}
      />
      <SecretSantaRowActions className="max-sm:w-full">
        <SecretSantaRowButton
          onClick={() =>
            navigate({ to: '/events/$eventId/edit', params: { eventId }, search: { tab: TabValues.secretSanta } })
          }
        >
          <Settings />
          Gérer mon Secret Santa
        </SecretSantaRowButton>
      </SecretSantaRowActions>
    </SecretSantaRow>
  );
};
