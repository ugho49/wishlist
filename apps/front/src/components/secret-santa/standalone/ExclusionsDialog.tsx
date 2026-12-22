import type { SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaUserItem } from '../secret-santa.types';
import type { StandaloneSecretSantaActions } from './useStandaloneSecretSantaActions';

import { useState } from 'react';

import { Button } from '../../ui/button';
import { Checkbox, ChoiceLabel } from '../../ui/choice';
import { Dialog } from '../../ui/dialog';
import { participantName } from './secret-santa-participant';

type ExclusionsDialogProps = {
  user: SecretSantaUserItem;
  others: SecretSantaUserItem[];
  onClose: () => void;
  actions: StandaloneSecretSantaActions;
};

export const ExclusionsDialog = ({ user, others, onClose, actions }: ExclusionsDialogProps) => {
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
      title={`${participantName(user.attendee)} ne doit pas tirer…`}
      description="Pratique pour les couples, qui s'offrent déjà un cadeau."
      size="sm"
      footer={
        <Button loading={actions.isPending} onClick={() => void save()}>
          Enregistrer
        </Button>
      }
    >
      <ul className="divide-y">
        {others.map(({ id, attendee }) => (
          <li key={id}>
            <ChoiceLabel
              control={<Checkbox checked={excluded.includes(id)} onCheckedChange={() => toggle(id)} />}
              className="min-h-12"
            >
              {participantName(attendee)}
            </ChoiceLabel>
          </li>
        ))}
      </ul>
    </Dialog>
  );
};
