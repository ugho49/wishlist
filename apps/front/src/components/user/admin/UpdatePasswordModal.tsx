import type { UserId } from '@wishlist/common';
import type { FormEvent } from 'react';

import { INPUT_LIMITS } from '@wishlist/common';
import { useState } from 'react';

import { useAdminUpdateUserProfileMutation } from '../../../gql';
import { useSettle } from '../../../hooks/useSettle';
import { PASSWORD_HINT } from '../../../utils/validation';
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
  const settle = useSettle();

  const { mutateAsync: updateUser, isPending: loading } = useAdminUpdateUserProfileMutation();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const updated = await settle(updateUser({ userId, input: { newPassword } }), {
      success: 'Mot de passe mis à jour',
    });
    if (!updated) return;

    setNewPassword('');
    onClose();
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
          minLength={INPUT_LIMITS.passwordMin}
          maxLength={INPUT_LIMITS.passwordMax}
          placeholder="********"
          error={newPassword.length > 0 && newPassword.length < INPUT_LIMITS.passwordMin}
          helperText={PASSWORD_HINT}
        />
      </form>
    </Dialog>
  );
};
