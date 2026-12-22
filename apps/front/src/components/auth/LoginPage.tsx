import { zodResolver } from '@hookform/resolvers/zod';
import LoginIcon from '@mui/icons-material/Login';
import { Alert, Button, Divider, Stack, styled, TextField, Typography } from '@mui/material';
import { useNavigate, useSearch } from '@tanstack/react-router';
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
import { LOGIN_RATE_LIMITED_MESSAGE } from './auth.messages';
import { GoogleButton } from './GoogleButton';

const schema = z.object({
  email: z.email('Email invalide'),
  password: z.string().min(1, 'Ce champ ne peut pas être vide'),
});

type FormFields = z.infer<typeof schema>;

const TitleStyled = styled(Typography)(({ theme }) => ({
  fontSize: '1.75rem',
  fontWeight: 600,
  color: theme.palette.text.primary,
  textAlign: 'center',
}));

const ButtonStyled = styled(Button)(() => ({
  paddingTop: 12,
  paddingBottom: 12,
  fontSize: '1rem',
  fontWeight: 600,
}));

const SocialButtonsStack = styled(Stack)(() => ({
  width: '100%',
  gap: 12,
  alignItems: 'center',
}));

const DividerStyled = styled(Divider)(() => ({
  marginTop: 16,
  marginBottom: 16,
}));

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
    <Stack
      spacing={4}
      sx={{
        alignItems: 'center',
      }}
    >
      <TitleStyled variant="h4">Connexion</TitleStyled>

      <Stack
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        spacing={3}
        sx={{
          width: '100%',
        }}
      >
        {formErrors.root && <Alert severity="error">{formErrors.root.message}</Alert>}

        <TextField
          {...register('email')}
          type="email"
          label="Email"
          fullWidth
          placeholder="votre@email.com"
          autoComplete="email"
          error={!!formErrors.email}
          helperText={formErrors.email?.message}
        />

        <TextField
          {...register('password')}
          type="password"
          label="Mot de passe"
          fullWidth
          placeholder="Votre mot de passe"
          autoComplete="current-password"
          error={!!formErrors.password}
          helperText={formErrors.password?.message}
        />

        <ButtonStyled
          type="submit"
          variant="contained"
          size="large"
          color="primary"
          fullWidth
          loading={isSubmitting}
          loadingPosition="start"
          startIcon={<LoginIcon />}
          disabled={isSubmitting || socialLoading}
        >
          Se connecter
        </ButtonStyled>

        <DividerStyled>
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
            }}
          >
            ou
          </Typography>
        </DividerStyled>

        <SocialButtonsStack>
          <GoogleButton
            loading={socialLoading}
            disabled={socialLoading}
            onSuccess={code => loginWithGoogle(code)}
            onError={() => onSocialError()}
            onStart={() => setSocialLoading(true)}
            iconSize={23}
          >
            Se connecter avec Google
          </GoogleButton>
          {/* <SocialButton
            variant="contained"
            loading={socialLoading}
            disabled={socialLoading}
            startIcon={<CustomIcon name="facebook" style={{ width: 24.5, height: 24.5 }} />}
          >
            Se connecter avec facebook
          </SocialButton> */}
        </SocialButtonsStack>
      </Stack>

      <Stack
        spacing={2}
        sx={{
          alignItems: 'center',
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'center',
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
            }}
          >
            Pas encore inscrit ?
          </Typography>
          <RouterLink to="/register" search={{ redirectUrl: redirectUrl === '/' ? undefined : redirectUrl }}>
            Créer un compte
          </RouterLink>
        </Stack>
        <RouterLink to="/forgot-password">Mot de passe oublié ?</RouterLink>
      </Stack>
    </Stack>
  );
};
