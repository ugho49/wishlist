import type { AttendeeId, EventId, SecretSantaId } from '@wishlist/common';
import type { SecretSantaAttendee, SecretSantaUserItem } from './secret-santa.types';

import { useQueryClient } from '@tanstack/react-query';
import { UserRoundPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { match } from 'ts-pattern';

import {
  rejectionMessage,
  rejectionPattern,
  useAddSecretSantaUsersMutation,
  useGetSecretSantaForEventQuery,
} from '../../gql';
import { useToast } from '../../hooks';
import { Button } from '../ui/button';
import { Checkbox, ChoiceLabel } from '../ui/choice';
import { Dialog } from '../ui/dialog';
import { SelectablePersonRow } from './SelectablePersonRow';

export type AddSecretSantaUsersFormDialogProps = {
  open: boolean;
  eventId: EventId;
  secretSantaId: SecretSantaId;
  eventAttendees: SecretSantaAttendee[];
  secretSantaAttendees: SecretSantaAttendee[];
  handleSubmit: (newSecretSantaUsers: SecretSantaUserItem[]) => void;
  handleClose: () => void;
};

const getSelectAllState = (selectedCount: number, total: number) => {
  if (selectedCount === 0) return false;
  return selectedCount === total ? true : 'indeterminate';
};

export const AddSecretSantaUsersFormDialog = ({
  open,
  eventId,
  secretSantaId,
  eventAttendees,
  secretSantaAttendees,
  handleSubmit,
  handleClose,
}: AddSecretSantaUsersFormDialogProps) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [selectedIds, setSelectedIds] = useState<AttendeeId[]>([]);

  const { mutateAsync: addUsersMutation, isPending: loading } = useAddSecretSantaUsersMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const addUsers = async () => {
    const res = await addUsersMutation({ id: secretSantaId, input: { attendeeIds: selectedIds } });
    await match(res.addSecretSantaUsers)
      .with({ __typename: 'AddSecretSantaUsersOutput' }, async output => {
        handleSubmit(output.users);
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
    if (!open) {
      setSelectedIds([]);
    }
  }, [open]);

  const candidates = useMemo(
    () => eventAttendees.filter(a => !secretSantaAttendees.find(s => s.id === a.id)),
    [eventAttendees, secretSantaAttendees],
  );
  const allSelected = selectedIds.length === candidates.length;

  const toggle = (id: AttendeeId) =>
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(selectedId => selectedId !== id) : [...prev, id]));

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!loading) handleClose();
      }}
      title="Ajouter des participants"
      footer={
        <Button fullWidth disabled={selectedIds.length === 0} loading={loading} onClick={() => addUsers()}>
          <UserRoundPlus />
          Ajouter {selectedIds.length} participant{selectedIds.length > 1 ? 's' : ''}
        </Button>
      }
    >
      {candidates.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground text-sm">Aucun participant à ajouter</p>
      ) : (
        <>
          <ChoiceLabel
            className="mb-1 flex-row-reverse justify-between border-b pb-1 font-medium"
            control={
              <Checkbox
                checked={getSelectAllState(selectedIds.length, candidates.length)}
                disabled={loading}
                onCheckedChange={() => setSelectedIds(allSelected ? [] : candidates.map(attendee => attendee.id))}
              />
            }
          >
            Tout sélectionner
          </ChoiceLabel>
          <ul>
            {candidates.map(({ id, user, pendingEmail }) => (
              <SelectablePersonRow
                key={id}
                name={user ? `${user.firstName} ${user.lastName}` : (pendingEmail ?? '')}
                detail={user ? user.email : <span className="text-warning">Invitation en attente</span>}
                pictureUrl={user?.pictureUrl}
                checked={selectedIds.includes(id)}
                disabled={loading}
                onToggle={() => toggle(id)}
              />
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
};
