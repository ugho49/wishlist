import type { SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaUserItem } from './secret-santa.types';
import type { SecretSantaActions } from './useSecretSantaActions';

import { useState } from 'react';

import { attendeeName } from '../event/attendee-name';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { SelectablePersonRow } from './SelectablePersonRow';

type ExclusionsDialogProps = {
  user: SecretSantaUserItem;
  /** All the participants, this one included. */
  users: SecretSantaUserItem[];
  onClose: () => void;
  actions: SecretSantaActions;
};

/** Mounted once open: it starts from the exclusions of the participant. */
export const ExclusionsDialog = ({ user, users, onClose, actions }: ExclusionsDialogProps) => {
  const [excluded, setExcluded] = useState<SecretSantaUserId[]>(user.exclusions);

  const toggle = (id: SecretSantaUserId) =>
    setExcluded(current => (current.includes(id) ? current.filter(other => other !== id) : [...current, id]));

  const save = async () => {
    if (await actions.setExclusions(user.id, excluded)) onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${attendeeName(user.attendee)} ne doit pas tirer…`}
      description="Pratique pour les couples, qui s'offrent déjà un cadeau."
      size="sm"
      footer={
        <Button loading={actions.isPending} onClick={() => void save()}>
          Enregistrer
        </Button>
      }
    >
      <ul>
        {users
          .filter(({ id }) => id !== user.id)
          .map(({ id, attendee }) => (
            <SelectablePersonRow
              key={id}
              name={attendeeName(attendee)}
              pictureUrl={attendee.user?.pictureUrl}
              checked={excluded.includes(id)}
              onToggle={() => toggle(id)}
            />
          ))}
      </ul>
    </Dialog>
  );
};
