import { zodResolver } from '@hookform/resolvers/zod';
import { useGoogleLogin } from '@react-oauth/google';
import { Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { BusinessRuleCode, useRequestUserEmailChangeMutation } from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { useToast } from '../../hooks/useToast';
import { zodEmail } from '../../utils/validation';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';

const schema = z.object({
  newEmail: zodEmail(),
  password: z.string(),
});

const schemaWithPassword = schema.extend({
  password: z.string().min(1, 'Ce champ ne peut pas être vide'),
});

type FormFields = z.infer<typeof schema>;

type EmailChangeFormProps = {
  /** How they prove that it is really them: by their password, or by Google when they have none. */
  proof: 'password' | 'google';
  /** The API took the request, or refused it: a change may be pending now. */
  onSettled: () => void;
};

export const EmailChangeForm = ({ proof, onSettled }: EmailChangeFormProps) => {
  const settle = useSettle();
  const { addToast } = useToast();
  // From the Google window to the answer of the API
  const [askingGoogle, setAskingGoogle] = useState(false);
  const withPassword = proof === 'password';

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({
    resolver: zodResolver(withPassword ? schemaWithPassword : schema),
    defaultValues: {
      newEmail: '',
      password: '',
    },
  });

  const { mutateAsync: requestEmailChange } = useRequestUserEmailChangeMutation();

  const requestChange = async (input: { newEmail: string; password?: string; googleCode?: string }) => {
    const requested = await settle(requestEmailChange({ input }), {
      success:
        'Un email de confirmation a été envoyé à votre nouvelle adresse. Vérifiez votre boîte de réception pour confirmer le changement.',
      messages: {
        [BusinessRuleCode.IdentityNotConfirmed]: withPassword
          ? 'Ce mot de passe est incorrect'
          : "Ce compte Google n'est pas celui qui est lié à votre compte Wishlist",
      },
    });
    if (requested) reset();
    onSettled();
  };

  const askGoogle = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: async ({ code }) => {
      await requestChange({ newEmail: getValues('newEmail'), googleCode: code });
      setAskingGoogle(false);
    },
    onError: () => {
      setAskingGoogle(false);
      addToast({ message: "Une erreur s'est produite", variant: 'error' });
    },
    // The window was closed, or the browser blocked it
    onNonOAuthError: () => setAskingGoogle(false),
  });

  const onSubmit = async ({ newEmail, password }: FormFields) => {
    if (withPassword) {
      await requestChange({ newEmail, password });
      return;
    }

    setAskingGoogle(true);
    askGoogle();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm leading-relaxed">
        Pour changer votre adresse email, entrez votre nouvelle adresse ci-dessous. Un email de confirmation sera envoyé
        à cette nouvelle adresse.
        {withPassword ? null : ' Google vous demandera d’abord de choisir votre compte.'}
      </p>

      <TextField
        {...register('newEmail')}
        label="Nouvelle adresse email"
        type="email"
        placeholder="nouvel-email@exemple.com"
        autoComplete="email"
        error={!!formErrors.newEmail}
        helperText={formErrors.newEmail?.message}
      />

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
      ) : null}

      <Button
        type="submit"
        variant="outline"
        loading={isSubmitting || askingGoogle}
        className="w-full sm:w-auto sm:self-end"
      >
        <Mail />
        Demander le changement
      </Button>
    </form>
  );
};
