import type { EventId, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaUserItem } from './secret-santa.types';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { match } from 'ts-pattern';

import {
  rejectionMessage,
  rejectionPattern,
  useGetSecretSantaForEventQuery,
  useUpdateSecretSantaUserMutation,
} from '../../gql';
import { useToast } from '../../hooks';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { SelectablePersonRow } from './SelectablePersonRow';

export interface ManageUserExclusionsDialogProps {
  open: boolean;
  eventId: EventId;
  secretSantaId: SecretSantaId;
  secretSantaUser: SecretSantaUserItem;
  otherSecretSantaUser: SecretSantaUserItem[];
  handleClose: () => void;
}

export const ManageUserExclusionsDialog = ({
  open,
  eventId,
  secretSantaId,
  secretSantaUser,
  otherSecretSantaUser,
  handleClose,
}: ManageUserExclusionsDialogProps) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [selected, setSelected] = useState<SecretSantaUserId[]>([]);

  const toggleSelect = useCallback(
    (id: SecretSantaUserId) => {
      const checked = selected.includes(id);

      if (checked) {
        setSelected(prev => prev.filter(i => i !== id));
      } else {
        setSelected(prev => [...prev, id]);
      }
    },
    [selected],
  );

  const { mutateAsync: updateUserMutation, isPending: loadingUpdateUser } = useUpdateSecretSantaUserMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const updateUser = async () => {
    const res = await updateUserMutation({
      id: secretSantaId,
      secretSantaUserId: secretSantaUser.id,
      input: { exclusions: selected },
    });
    await match(res.updateSecretSantaUser)
      .with({ __typename: 'VoidOutput' }, async () => {
        handleClose();
        addToast({ message: 'Les exclusions ont été mises à jour', variant: 'success' });
        await queryClient.invalidateQueries({ queryKey: useGetSecretSantaForEventQuery.getKey({ eventId }) });
      })
      .with({ __typename: 'ValidationRejection' }, rejection =>
        addToast({
          message:
            rejection.errors.length > 0
              ? rejection.errors.map(error => error.message).join(', ')
              : rejectionMessage(rejection),
          variant: 'error',
        }),
      )
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  useEffect(() => {
    setSelected(secretSantaUser?.exclusions || []);
  }, [secretSantaUser]);

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!loadingUpdateUser) handleClose();
      }}
      size="sm"
      title="Exclusions"
      description="Sélectionnez les participants que vous souhaitez exclure de votre tirage."
      footer={
        <Button fullWidth loading={loadingUpdateUser} onClick={() => updateUser()}>
          Enregistrer les modifications
        </Button>
      }
    >
      <ul>
        {otherSecretSantaUser.map(({ id, attendee }) => (
          <SelectablePersonRow
            key={id}
            name={attendee.pendingEmail || `${attendee.user?.firstName} ${attendee.user?.lastName}`}
            pictureUrl={attendee.user?.pictureUrl}
            checked={selected.includes(id)}
            onToggle={() => toggleSelect(id)}
          />
        ))}
      </ul>
    </Dialog>
  );
};
