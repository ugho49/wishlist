import type { AttendeeId } from '@wishlist/common';
import type { SecretSantaAttendee } from './secret-santa.types';
import type { SecretSantaActions } from './useSecretSantaActions';

import { UserRoundPlus } from 'lucide-react';
import { useState } from 'react';

import { attendeeName } from '../event/attendee-name';
import { Button } from '../ui/button';
import { Checkbox, ChoiceLabel } from '../ui/choice';
import { Dialog } from '../ui/dialog';
import { SelectablePersonRow } from './SelectablePersonRow';

type AddSecretSantaUsersFormDialogProps = {
  /** The attendees of the event who do not take part yet. */
  candidates: SecretSantaAttendee[];
  onClose: () => void;
  actions: SecretSantaActions;
};

const getSelectAllState = (selectedCount: number, total: number) => {
  if (selectedCount === 0) return false;
  return selectedCount === total ? true : 'indeterminate';
};

/** Mounted once open, with nobody selected. */
export const AddSecretSantaUsersFormDialog = ({ candidates, onClose, actions }: AddSecretSantaUsersFormDialogProps) => {
  const [selectedIds, setSelectedIds] = useState<AttendeeId[]>([]);
  const loading = actions.isPending;
  const allSelected = selectedIds.length === candidates.length;

  const toggle = (id: AttendeeId) =>
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(selectedId => selectedId !== id) : [...prev, id]));

  const add = async () => {
    if (await actions.addAttendees(selectedIds)) onClose();
  };

  return (
    <Dialog
      open
      onClose={() => {
        if (!loading) onClose();
      }}
      title="Ajouter des participants"
      footer={
        <Button fullWidth disabled={selectedIds.length === 0} loading={loading} onClick={() => void add()}>
          <UserRoundPlus />
          Ajouter {selectedIds.length} participant{selectedIds.length > 1 ? 's' : ''}
        </Button>
      }
    >
      <ChoiceLabel
        className="mb-1 flex-row-reverse justify-between border-b pb-1 font-medium"
        control={
          <Checkbox
            checked={getSelectAllState(selectedIds.length, candidates.length)}
            disabled={loading}
            onCheckedChange={() => setSelectedIds(allSelected ? [] : candidates.map(({ id }) => id))}
          />
        }
      >
        Tout sélectionner
      </ChoiceLabel>
      <ul>
        {candidates.map(attendee => (
          <SelectablePersonRow
            key={attendee.id}
            name={attendeeName(attendee)}
            detail={attendee.user ? attendee.user.email : <span className="text-warning">Invitation en attente</span>}
            pictureUrl={attendee.user?.pictureUrl}
            checked={selectedIds.includes(attendee.id)}
            disabled={loading}
            onToggle={() => toggle(attendee.id)}
          />
        ))}
      </ul>
    </Dialog>
  );
};
