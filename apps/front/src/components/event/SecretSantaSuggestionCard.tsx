import type { EventId } from '@wishlist/common';

import { useNavigate } from '@tanstack/react-router';
import { Plus, TreePine, X } from 'lucide-react';
import { useState } from 'react';

import { useCreateSecretSanta } from '../../hooks';
import { EditSecretSantaFormDialog } from '../secret-santa/EditSecretSantaFormDialog';
import { Button } from '../ui/button';
import { Tooltip } from '../ui/tooltip';
import { EditEventTab } from './edit-event-tab';
import { SecretSantaRow, SecretSantaRowActions, SecretSantaRowButton, SecretSantaRowLead } from './SecretSantaHeroRow';

interface SecretSantaSuggestionCardProps {
  eventId: EventId;
  onDismiss: () => void;
}

export function SecretSantaSuggestionCard({ eventId, onDismiss }: SecretSantaSuggestionCardProps) {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  const { createSecretSanta, loading } = useCreateSecretSanta(eventId);

  return (
    <>
      <SecretSantaRow aria-label="Suggestion Secret Santa">
        <SecretSantaRowLead
          className="max-sm:pr-9"
          visual={<TreePine />}
          withGiftBadge={false}
          eyebrow="Secret Santa · suggestion"
          title="Organisez un Secret Santa !"
          subtitle="Tirez au sort qui offre à qui, avec un budget max."
        />
        <SecretSantaRowActions className="max-sm:w-full">
          <SecretSantaRowButton loading={loading} onClick={() => setOpenDialog(true)}>
            <Plus />
            Créer un Secret Santa
          </SecretSantaRowButton>
          <Tooltip title="Ne plus suggérer">
            <Button
              variant="ghost"
              size="icon"
              onClick={onDismiss}
              aria-label="Ne plus suggérer"
              className="text-muted-foreground max-sm:absolute max-sm:top-2 max-sm:-right-2"
            >
              <X />
            </Button>
          </Tooltip>
        </SecretSantaRowActions>
      </SecretSantaRow>

      <EditSecretSantaFormDialog
        title="Créer un secret santa"
        open={openDialog}
        saveButtonText="Créer"
        input={{}}
        handleClose={() => setOpenDialog(false)}
        handleSubmit={async input => {
          const created = await createSecretSanta(input);
          if (created) {
            void navigate({
              to: '/events/$eventId/edit',
              params: { eventId },
              search: { tab: EditEventTab.secretSanta },
            });
          }
          return created;
        }}
      />
    </>
  );
}
