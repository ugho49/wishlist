import type { SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaStep } from './SecretSantaStatusCard';
import type { SecretSantaEvent, SecretSantaItem } from './secret-santa.types';

import { Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { SecretSantaStatus } from '../../gql';
import { wholeEurosFormatter } from '../../utils/currency.utils';
import { isPastDay } from '../../utils/date.utils';
import { ConfirmButton } from '../common/ConfirmButton';
import { AddSecretSantaUsersFormDialog } from './AddSecretSantaUsersFormDialog';
import { drawBlockedReason, MIN_PARTICIPANTS } from './draw-blocked-reason';
import { EditSecretSantaFormDialog } from './EditSecretSantaFormDialog';
import { ExclusionsDialog } from './ExclusionsDialog';
import { ManageStack } from './SecretSantaManageCard';
import { SecretSantaParticipantsCard } from './SecretSantaParticipantsCard';
import { SecretSantaSettingsCard } from './SecretSantaSettingsCard';
import { SecretSantaStatusCard } from './SecretSantaStatusCard';
import { useSecretSantaActions } from './useSecretSantaActions';

type SecretSantaProps = {
  secretSanta: SecretSantaItem;
  event: SecretSantaEvent;
};

const getDrawStepState = (started: boolean, participantsReady: boolean): SecretSantaStep['state'] => {
  if (started) return 'done';
  return participantsReady ? 'current' : 'todo';
};

/** The Secret Santa of an event, for its organizers. */
export const SecretSanta = ({ secretSanta, event }: SecretSantaProps) => {
  const actions = useSecretSantaActions(event.id, secretSanta.id);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [excludingId, setExcludingId] = useState<SecretSantaUserId>();

  const { users, budget, description } = secretSanta;
  const started = secretSanta.status === SecretSantaStatus.Started;
  const eventInPast = isPastDay(event.eventDate);
  const excluding = users.find(({ id }) => id === excludingId);
  const candidates = event.attendees.filter(({ id }) => !users.some(({ attendee }) => attendee.id === id));

  // The status card has its own words for a past event
  const blockedReason = useMemo(
    () => (started ? undefined : drawBlockedReason(users, { isPast: false })),
    [started, users],
  );

  const participantsReady = users.length >= MIN_PARTICIPANTS && !blockedReason;
  const steps: SecretSantaStep[] = [
    {
      label: 'Réglages',
      hint: budget ? `${wholeEurosFormatter.format(budget)} max` : 'Budget libre',
      state: 'done',
    },
    {
      label: 'Participants',
      hint: participantsReady
        ? `${users.length} participant${users.length > 1 ? 's' : ''}`
        : `${MIN_PARTICIPANTS} minimum`,
      state: participantsReady || started ? 'done' : 'current',
    },
    {
      label: 'Tirage',
      hint: started ? 'Effectué' : 'À lancer',
      state: getDrawStepState(started, participantsReady),
    },
  ];

  return (
    <ManageStack>
      <SecretSantaStatusCard
        started={started}
        eventInPast={eventInPast}
        drawBlockedReason={blockedReason}
        steps={steps}
        loading={actions.isPending}
        onStart={() => void actions.start()}
        onCancel={() => void actions.cancel()}
      />

      <SecretSantaSettingsCard
        budget={budget}
        description={description}
        editable={!started}
        loading={actions.isPending}
        onEdit={() => setEditing(true)}
      />

      <SecretSantaParticipantsCard
        users={users}
        editable={!started}
        canAdd={candidates.length > 0}
        loading={actions.isPending}
        onAdd={() => setAdding(true)}
        onManageExclusions={setExcludingId}
        onRemove={id => void actions.removeParticipant(id)}
      />

      {!started && (
        <ConfirmButton
          confirmTitle="Supprimer le Secret Santa ?"
          confirmText="Les participants, exclusions et réglages seront définitivement supprimés."
          confirmButton="Supprimer"
          destructive
          variant="destructive-ghost"
          className="self-center"
          disabled={actions.isPending}
          onClick={() => void actions.remove()}
        >
          <Trash2 />
          Supprimer le Secret Santa
        </ConfirmButton>
      )}

      <EditSecretSantaFormDialog
        title="Modifier le Secret Santa"
        open={editing}
        saveButtonText="Modifier"
        handleSubmit={actions.update}
        handleClose={() => setEditing(false)}
        input={{ budget, description }}
      />

      {adding ? (
        <AddSecretSantaUsersFormDialog candidates={candidates} onClose={() => setAdding(false)} actions={actions} />
      ) : null}

      {excluding ? (
        <ExclusionsDialog user={excluding} users={users} onClose={() => setExcludingId(undefined)} actions={actions} />
      ) : null}
    </ManageStack>
  );
};
