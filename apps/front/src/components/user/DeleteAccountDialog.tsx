import type { IdentityProof } from './identity-proof';

import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useDeleteAccountMutation } from '../../gql';
import { useLogout } from '../../hooks/useLogout';
import { useSettle } from '../../hooks/useSettle';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { TextField } from '../ui/field';
import { identityRefusedMessage } from './identity-proof';
import { useGoogleProof } from './useGoogleProof';

const schema = z.object({ password: z.string() });
const schemaWithPassword = z.object({ password: z.string().min(1, 'Ce champ ne peut pas être vide') });

type FormFields = z.infer<typeof schema>;

const CONSEQUENCES = [
  'Vos listes et leurs souhaits sont supprimés. Une liste gérée à deux reste à l’autre personne.',
  'Les évènements que vous organisez passent à un autre participant. Si vous y êtes la seule personne inscrite, ils sont supprimés.',
  'Les cadeaux que vous aviez réservés redeviennent disponibles.',
  'Dans un tirage de Secret Santa déjà fait, votre place reste, sans votre nom. Prévenez l’organisateur pour qu’il refasse le tirage.',
];

type DeleteAccountDialogProps = {
  proof: IdentityProof;
  open: boolean;
  onClose: () => void;
};

export const DeleteAccountDialog = ({ proof, open, onClose }: DeleteAccountDialogProps) => {
  const settle = useSettle();
  const logout = useLogout();
  const formId = useId();
  const withPassword = proof === 'password';

  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({
    resolver: zodResolver(withPassword ? schemaWithPassword : schema),
    defaultValues: { password: '' },
  });

  const { mutateAsync: deleteAccount } = useDeleteAccountMutation();

  const removeAccount = async (input: { password?: string; googleCode?: string }) => {
    const deleted = await settle(deleteAccount({ input }), {
      success: 'Votre compte est supprimé',
      messages: {
        ...identityRefusedMessage(proof),
        ForbiddenRejection: 'Un super-administrateur ne peut pas supprimer son propre compte',
      },
    });
    if (deleted) await logout({ to: '/' });
  };

  const { askGoogle, askingGoogle } = useGoogleProof(googleCode => removeAccount({ googleCode }));
  const deleting = isSubmitting || askingGoogle;

  const onSubmit = async ({ password }: FormFields) => {
    if (withPassword) await removeAccount({ password });
    else askGoogle();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      locked={deleting}
      title="Supprimer votre compte ?"
      description="C’est immédiat et définitif : personne ne pourra le récupérer."
      footer={
        <>
          <Button variant="ghost" disabled={deleting} onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} variant="destructive" loading={deleting}>
            <Trash2 />
            Supprimer définitivement
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed marker:text-muted-foreground">
          {CONSEQUENCES.map(consequence => (
            <li key={consequence}>{consequence}</li>
          ))}
        </ul>

        {withPassword ? (
          <TextField
            {...register('password')}
            label="Mot de passe actuel"
            type="password"
            placeholder="********"
            autoComplete="current-password"
            error={!!formErrors.password}
            helperText={formErrors.password?.message}
          />
        ) : (
          <p className="text-muted-foreground text-sm leading-relaxed">
            Google vous demandera d’abord de choisir votre compte.
          </p>
        )}
      </form>
    </Dialog>
  );
};
