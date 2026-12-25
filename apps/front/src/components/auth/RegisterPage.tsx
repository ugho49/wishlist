import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import { z } from 'zod';

import {
  BusinessRuleCode,
  rejectionMessage,
  rejectionPattern,
  useAuthLoginMutation,
  useAuthLoginWithGoogleMutation,
  useAuthRegisterUserMutation,
} from '../../gql';
import { useStartSession } from '../../hooks/useStartSession';
import { useToast } from '../../hooks/useToast';
import { safeRedirectUrl } from '../../utils/auth-redirect';
import { zodRequiredString } from '../../utils/validation';
import { RouterLink } from '../common/RouterLink';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { AuthDivider, AuthLinkRow, AuthLinks, AuthTitle } from './AuthLayout';
import { SIGN_UP_RATE_LIMITED_MESSAGE } from './auth.messages';
import { GoogleButton } from './GoogleButton';

const schema = z.object({
  email: z.email({ message: 'Email invalide' }).max(200, '200 caractères maximum'),
  password: z.string().min(8, '8 caractères minimum').max(50, '50 caractères maximum'),
  firstname: zodRequiredString().max(50, '50 caractères maximum'),
  lastname: zodRequiredString().max(50, '50 caractères maximum'),
});

type FormFields = z.infer<typeof schema>;

export const RegisterPage = () => {
  const startSession = useStartSession();
  const navigate = useNavigate();
  const { redirectUrl } = useSearch({ from: '/_anonymous-with-layout/register' });
  const { addToast } = useToast();
  const [socialLoading, setSocialLoading] = useState(false);

  const {
    register,
    setError,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({ resolver: zodResolver(schema) });

  const handleRegisterSuccess = (accessToken: string, refreshToken: string, from: 'social' | 'email') => {
    addToast({ message: 'Bienvenue sur wishlist 👋', variant: 'default' });

    startSession({ accessToken, refreshToken });

    // Back to what they were doing; otherwise new users get the welcome page
    void (redirectUrl
      ? navigate({ href: safeRedirectUrl(redirectUrl) })
      : navigate({ to: '/welcome', search: { from } }));
  };

  const onSocialError = () => {
    setSocialLoading(false);
    addToast({ message: "Une erreur s'est produite", variant: 'error' });
  };

  const { mutateAsync: registerUserMutation } = useAuthRegisterUserMutation({
    onError: () => setError('root', { message: "Une erreur s'est produite." }),
  });
  const { mutateAsync: loginMutation } = useAuthLoginMutation({
    onError: () => setError('root', { message: "Une erreur s'est produite." }),
  });
  const { mutateAsync: loginWithGoogleMutation } = useAuthLoginWithGoogleMutation({
    onError: () => onSocialError(),
  });

  const registerUser = async (data: FormFields) => {
    const registerRes = await registerUserMutation({ input: data });
    const registered = match(registerRes.registerUser)
      .returnType<boolean>()
      .with({ __typename: 'CurrentUser' }, () => true)
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited }, () => {
        setError('root', { message: SIGN_UP_RATE_LIMITED_MESSAGE });
        return false;
      })
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.EmailAlreadyTaken }, () => {
        setError('email', { message: 'Cet email est déjà utilisé' });
        return false;
      })
      .with(rejectionPattern, rejection => {
        setError('root', { message: rejectionMessage(rejection) });
        return false;
      })
      .exhaustive();

    if (!registered) return;

    const loginRes = await loginMutation({ input: { email: data.email, password: data.password } });
    match(loginRes.login)
      .with({ __typename: 'LoginOutput' }, output =>
        handleRegisterSuccess(output.accessToken, output.refreshToken, 'email'),
      )
      .with(rejectionPattern, () => {
        // Account created but auto-login failed: let the user sign in manually
        addToast({ message: 'Votre compte a été créé, veuillez vous connecter', variant: 'info' });
        void navigate({ to: '/login', search: { email: data.email, redirectUrl } });
      })
      .exhaustive();
  };

  const registerWithGoogle = async (code: string) => {
    const res = await loginWithGoogleMutation({ input: { code, createUserIfNotExists: true } });
    match(res.loginWithGoogle)
      .with({ __typename: 'LoginWithGoogleOutput' }, output =>
        handleRegisterSuccess(output.accessToken, output.refreshToken, 'social'),
      )
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited }, () => {
        setSocialLoading(false);
        addToast({ message: SIGN_UP_RATE_LIMITED_MESSAGE, variant: 'error' });
      })
      .with(rejectionPattern, rejection => {
        setSocialLoading(false);
        addToast({ message: rejectionMessage(rejection), variant: 'error' });
      })
      .exhaustive();
  };

  const onSubmit = (data: FormFields) => registerUser(data);

  return (
    <div className="flex flex-col gap-6">
      <AuthTitle>Créer un compte</AuthTitle>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {formErrors.root ? <Alert severity="error">{formErrors.root.message}</Alert> : null}

        <div className="grid grid-cols-2 items-start gap-3">
          <TextField
            {...register('firstname')}
            label="Prénom"
            placeholder="Votre prénom"
            autoComplete="given-name"
            error={!!formErrors.firstname}
            helperText={formErrors.firstname?.message}
          />

          <TextField
            {...register('lastname')}
            label="Nom"
            placeholder="Votre nom"
            autoComplete="family-name"
            error={!!formErrors.lastname}
            helperText={formErrors.lastname?.message}
          />
        </div>

        <TextField
          {...register('email')}
          type="email"
          label="Email"
          placeholder="votre@email.com"
          autoComplete="email"
          error={!!formErrors.email}
          helperText={formErrors.email?.message}
        />

        <TextField
          {...register('password')}
          type="password"
          label="Mot de passe"
          placeholder="Choisissez un mot de passe sécurisé"
          autoComplete="new-password"
          error={!!formErrors.password}
          helperText={formErrors.password?.message}
        />

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          disabled={isSubmitting || socialLoading}
          className="mt-2"
        >
          <UserPlus />
          Créer mon compte
        </Button>

        <AuthDivider />

        <GoogleButton
          loading={socialLoading}
          disabled={socialLoading}
          onSuccess={code => registerWithGoogle(code)}
          onError={() => onSocialError()}
          onStart={() => setSocialLoading(true)}
        >
          S'inscrire avec Google
        </GoogleButton>
      </form>

      <AuthLinks>
        <AuthLinkRow>
          Déjà inscrit ?
          <RouterLink to="/login" search={{ redirectUrl }}>
            Se connecter
          </RouterLink>
        </AuthLinkRow>
        <RouterLink to="/forgot-password">Mot de passe oublié ?</RouterLink>
      </AuthLinks>
    </div>
  );
};
