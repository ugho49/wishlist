import type { UserId } from '@wishlist/common';
import type { FormEvent } from 'react';

import { useState } from 'react';
import { match } from 'ts-pattern';

import { rejectionMessage, rejectionPattern, useAdminUpdateUserProfileMutation } from '../../../gql';
import { useToast } from '../../../hooks/useToast';
import { Button } from '../../ui/button';
import { Dialog } from '../../ui/dialog';
import { TextField } from '../../ui/field';

const FORM_ID = 'admin-update-password';

export type UpdatePasswordModalProps = {
  open: boolean;
  onClose: () => void;
  userId: UserId;
};

export const UpdatePasswordModal = ({ onClose, open, userId }: UpdatePasswordModalProps) => {
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const { mutateAsync: updateUser } = useAdminUpdateUserProfileMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
    onSettled: () => setLoading(false),
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await updateUser({ userId, input: { newPassword } });
    match(res.adminUpdateUserProfile)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Mot de passe mis à jour', variant: 'success' });
        setNewPassword('');
        onClose();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Changer le mot de passe"
      description="Entrer ci dessous le nouveau mot de passe de l'utilisateur"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button type="submit" form={FORM_ID} loading={loading}>
            Appliquer
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit}>
        <TextField
          autoFocus
          type="password"
          autoComplete="new-password"
          aria-label="Nouveau mot de passe"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          disabled={loading}
          required
          minLength={8}
          maxLength={50}
          placeholder="********"
          error={newPassword.length > 0 && newPassword.length < 8}
          helperText="8 caractères minimum"
        />
      </form>
    </Dialog>
  );
};
