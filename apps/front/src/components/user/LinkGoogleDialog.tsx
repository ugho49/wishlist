import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useLinkCurrentUserWithGoogleMutation } from '../../gql';
import { useCurrentUser, usePatchCurrentUser } from '../../hooks/useCurrentUser';
import { useSettle } from '../../hooks/useSettle';
import { CustomIcon } from '../common/CustomIcon';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { TextField } from '../ui/field';
import { identityRefusedMessage } from './identity-proof';
import { useGoogleCode } from './useGoogleCode';

const schema = z.object({ password: z.string().min(1, 'Ce champ ne peut pas être vide') });

type FormFields = z.infer<typeof schema>;

type LinkGoogleDialogProps = {
  open: boolean;
  onClose: () => void;
};

/** Asks for the password first: from then on, the Google account opens this one without it. */
export const LinkGoogleDialog = ({ open, onClose }: LinkGoogleDialogProps) => {
  const user = useCurrentUser();
  const patchCurrentUser = usePatchCurrentUser();
  const settle = useSettle();
  const formId = useId();

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors: formErrors },
  } = useForm<FormFields>({ resolver: zodResolver(schema), defaultValues: { password: '' } });

  const { mutateAsync: linkGoogle } = useLinkCurrentUserWithGoogleMutation();

  const { askGoogle, askingGoogle } = useGoogleCode(async code => {
    const account = await settle(linkGoogle({ input: { code, password: getValues('password') } }), {
      success: 'Compte Google lié avec succès',
      messages: {
        ...identityRefusedMessage('password'),
        // Google refused the code: the session of the user is fine
        UnauthorizedRejection: 'La connexion à Google a échoué, réessayez',
      },
    });
    if (!account) return;

    patchCurrentUser({ accounts: [...(user?.accounts ?? []), account] });
    onClose();
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      locked={askingGoogle}
      size="sm"
      title="Lier votre compte Google"
      description="Vous pourrez ensuite vous connecter avec Google, sans mot de passe."
      footer={
        <>
          <Button variant="ghost" disabled={askingGoogle} onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} variant="outline" loading={askingGoogle}>
            <span aria-hidden>
              <CustomIcon name="google" style={{ width: 18, height: 18 }} />
            </span>
            Continuer avec Google
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit(askGoogle)} noValidate>
        <TextField
          {...register('password')}
          label="Mot de passe actuel"
          type="password"
          placeholder="********"
          autoComplete="current-password"
          error={!!formErrors.password}
          helperText={formErrors.password?.message ?? 'Pour vérifier que c’est bien vous.'}
        />
      </form>
    </Dialog>
  );
};
