import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { INPUT_LIMITS } from '@wishlist/common';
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
import { useSettle } from '../../hooks/useSettle';
import { useStartSession } from '../../hooks/useStartSession';
import { useToast } from '../../hooks/useToast';
import { safeRedirectUrl } from '../../utils/auth-redirect';
import { errorMessage } from '../../utils/user-facing-error';
import { zodEmail, zodNewPassword, zodRequiredString } from '../../utils/validation';
import { RouterLink } from '../common/RouterLink';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { AuthDivider, AuthLinkRow, AuthLinks, AuthTitle } from './AuthLayout';
import { SIGN_UP_RATE_LIMITED_MESSAGE } from './auth.messages';
import { GoogleButton } from './GoogleButton';

const schema = z.object({
  email: zodEmail(),
  password: zodNewPassword(),
  firstname: zodRequiredString(INPUT_LIMITS.personName),
  lastname: zodRequiredString(INPUT_LIMITS.personName),
});

type FormFields = z.infer<typeof schema>;

export const RegisterPage = () => {
  const startSession = useStartSession();
  const navigate = useNavigate();
  const { redirectUrl } = useSearch({ from: '/_anonymous-with-layout/register' });
  const { addToast } = useToast();
  const settle = useSettle();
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

    // Back to what they were doing, which asks for the code of the email if it needs to
    if (redirectUrl) {
      void navigate({ href: safeRedirectUrl(redirectUrl) });
      return;
    }

    // Google already knows the address
    void (from === 'social'
      ? navigate({ to: '/welcome', search: { from } })
      : navigate({ to: '/verify-email', search: { redirectUrl: `/welcome?from=${from}` } }));
  };

  const onSocialError = () => {
    setSocialLoading(false);
    addToast({ message: "Une erreur s'est produite", variant: 'error' });
  };

  const { mutateAsync: registerUserMutation } = useAuthRegisterUserMutation();
  const { mutateAsync: loginMutation } = useAuthLoginMutation();
  const { mutateAsync: loginWithGoogleMutation } = useAuthLoginWithGoogleMutation();

  const createAccount = async (data: FormFields): Promise<boolean> => {
    try {
      const res = await registerUserMutation({ input: data });
      return match(res.registerUser)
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
    } catch (error) {
      setError('root', { message: errorMessage(error) });
      return false;
    }
  };

  const registerUser = async (data: FormFields) => {
    if (!(await createAccount(data))) return;

    const session = await loginMutation({ input: { email: data.email, password: data.password } }).catch(
      () => undefined,
    );
    if (session?.login.__typename === 'LoginOutput') {
      handleRegisterSuccess(session.login.accessToken, session.login.refreshToken, 'email');
      return;
    }

    // Account created but auto-login failed: let the user sign in manually
    addToast({ message: 'Votre compte a été créé, veuillez vous connecter', variant: 'info' });
    void navigate({ to: '/login', search: { email: data.email, redirectUrl } });
  };

  const registerWithGoogle = async (code: string) => {
    const output = await settle(loginWithGoogleMutation({ input: { code, createUserIfNotExists: true } }), {
      messages: {
        [BusinessRuleCode.RateLimited]: SIGN_UP_RATE_LIMITED_MESSAGE,
        UnauthorizedRejection: 'Impossible de vous connecter avec ce compte Google',
      },
    });
    if (output) handleRegisterSuccess(output.accessToken, output.refreshToken, 'social');
    else setSocialLoading(false);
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

        {/* In a new tab: what is typed above stays */}
        <p className="text-pretty text-center text-muted-foreground text-sm">
          En créant un compte, vous confirmez avoir au moins 15 ans et vous acceptez les{' '}
          <RouterLink to="/terms" target="_blank">
            conditions d'utilisation
          </RouterLink>
          . Vos données sont traitées selon la{' '}
          <RouterLink to="/privacy" target="_blank">
            politique de confidentialité
          </RouterLink>
          .
        </p>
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
