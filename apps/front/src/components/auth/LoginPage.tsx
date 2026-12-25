import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { match, P } from 'ts-pattern';
import { z } from 'zod';

import {
  BusinessRuleCode,
  rejectionMessage,
  rejectionPattern,
  useAuthLoginMutation,
  useAuthLoginWithGoogleMutation,
} from '../../gql';
import { useStartSession } from '../../hooks/useStartSession';
import { useToast } from '../../hooks/useToast';
import { safeRedirectUrl } from '../../utils/auth-redirect';
import { RouterLink } from '../common/RouterLink';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { AuthDivider, AuthLinkRow, AuthLinks, AuthTitle } from './AuthLayout';
import { LOGIN_RATE_LIMITED_MESSAGE } from './auth.messages';
import { GoogleButton } from './GoogleButton';

const schema = z.object({
  email: z.email('Email invalide'),
  password: z.string().min(1, 'Ce champ ne peut pas être vide'),
});

type FormFields = z.infer<typeof schema>;

export const LoginPage = () => {
  const startSession = useStartSession();
  const { addToast } = useToast();
  const [socialLoading, setSocialLoading] = useState(false);
  const navigate = useNavigate();
  const { redirectUrl, email: emailFromSearch } = useSearch({ from: '/_anonymous-with-layout/login' });
  const {
    register,
    setError,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    defaultValues: { email: emailFromSearch || '' },
  });

  const handleLoginSuccess = (accessToken: string, refreshToken: string) => {
    addToast({ message: 'Heureux de vous revoir 🤓', variant: 'default' });

    startSession({ accessToken, refreshToken });

    void navigate({ href: safeRedirectUrl(redirectUrl) });
  };

  const onSocialError = () => {
    setSocialLoading(false);
    addToast({ message: "Une erreur s'est produite", variant: 'error' });
  };

  const { mutateAsync: loginMutation } = useAuthLoginMutation({
    onError: () => setError('root', { message: "Une erreur s'est produite." }),
  });
  const { mutateAsync: loginWithGoogleMutation } = useAuthLoginWithGoogleMutation({
    onError: () => onSocialError(),
  });

  const login = async (data: FormFields) => {
    const res = await loginMutation({ input: data });
    match(res.login)
      .with({ __typename: 'LoginOutput' }, output => handleLoginSuccess(output.accessToken, output.refreshToken))
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited }, () =>
        setError('root', { message: LOGIN_RATE_LIMITED_MESSAGE }),
      )
      .with({ __typename: P.union('UnauthorizedRejection', 'ValidationRejection') }, () =>
        setError('root', { message: 'Email ou mot de passe incorrect' }),
      )
      .with(rejectionPattern, rejection => setError('root', { message: rejectionMessage(rejection) }))
      .exhaustive();
  };

  const loginWithGoogle = async (code: string) => {
    const res = await loginWithGoogleMutation({ input: { code, createUserIfNotExists: false } });
    match(res.loginWithGoogle)
      .with({ __typename: 'LoginWithGoogleOutput' }, output =>
        handleLoginSuccess(output.accessToken, output.refreshToken),
      )
      .with({ __typename: 'UnauthorizedRejection' }, () => {
        setSocialLoading(false);
        addToast({ message: 'Impossible de vous connecter avec ce compte Google', variant: 'error' });
      })
      .with(rejectionPattern, rejection => {
        setSocialLoading(false);
        addToast({ message: rejectionMessage(rejection), variant: 'error' });
      })
      .exhaustive();
  };

  const onSubmit = (data: FormFields) => login(data);

  return (
    <div className="flex flex-col gap-6">
      <AuthTitle>Connexion</AuthTitle>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {formErrors.root ? <Alert severity="error">{formErrors.root.message}</Alert> : null}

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
          placeholder="Votre mot de passe"
          autoComplete="current-password"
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
          <LogIn />
          Se connecter
        </Button>

        <AuthDivider />

        <GoogleButton
          loading={socialLoading}
          disabled={socialLoading}
          onSuccess={code => loginWithGoogle(code)}
          onError={() => onSocialError()}
          onStart={() => setSocialLoading(true)}
        >
          Se connecter avec Google
        </GoogleButton>
      </form>

      <AuthLinks>
        <AuthLinkRow>
          Pas encore inscrit ?
          <RouterLink to="/register" search={{ redirectUrl: redirectUrl === '/' ? undefined : redirectUrl }}>
            Créer un compte
          </RouterLink>
        </AuthLinkRow>
        <RouterLink to="/forgot-password">Mot de passe oublié ?</RouterLink>
      </AuthLinks>
    </div>
  );
};
