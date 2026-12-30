import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { MailCheck } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import { z } from 'zod';

import {
  BusinessRuleCode,
  rejectionMessage,
  rejectionPattern,
  useSendEmailVerificationMutation,
  useVerifyEmailMutation,
} from '../../gql';
import { useCurrentUser, usePatchCurrentUser } from '../../hooks/useCurrentUser';
import { useSettle } from '../../hooks/useSettle';
import { useToast } from '../../hooks/useToast';
import { safeRedirectUrl } from '../../utils/auth-redirect';
import { errorMessage } from '../../utils/user-facing-error';
import { Logo } from '../common/Logo';
import { PageMain } from '../common/PageMain';
import { RouterLink } from '../common/RouterLink';
import { Button } from '../ui/button';
import { Spinner } from '../ui/feedback';
import { TextField } from '../ui/field';
import { AuthLinkRow, AuthLinks, AuthTitle } from './AuthLayout';
import { VERIFICATION_CODE_RATE_LIMITED_MESSAGE } from './auth.messages';

const schema = z.object({
  verificationCode: z
    .string()
    .transform(code => code.replaceAll(/\s/g, ''))
    .pipe(z.string().regex(/^\d{6}$/, 'Le code compte 6 chiffres')),
});

type FormFields = z.infer<typeof schema>;

type VerifyEmailPageProps = {
  /** From the link of the email: sent right away. */
  code?: string;
  /** Where they were going, once the address is confirmed. */
  redirectUrl?: string;
  /** Where « Plus tard » leads, when what they were doing needs a confirmed address. The same place otherwise. */
  laterUrl?: string;
};

export const VerifyEmailPage = ({ code, redirectUrl, laterUrl }: VerifyEmailPageProps) => {
  const user = useCurrentUser({ required: true });
  const patchCurrentUser = usePatchCurrentUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const settle = useSettle();
  const { addToast } = useToast();
  const linkUsedRef = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({ resolver: zodResolver(schema), defaultValues: { verificationCode: code ?? '' } });

  const { mutateAsync: verifyEmail } = useVerifyEmailMutation();
  const { mutateAsync: sendEmailVerification, isPending: sending } = useSendEmailVerificationMutation();

  // Replaces this page: going back must not ask for the code again
  const goTo = useCallback(
    (url: string | undefined) => void navigate({ href: safeRedirectUrl(url), replace: true }),
    [navigate],
  );

  const onSubmit = useCallback(
    async (input: FormFields) => {
      try {
        const res = await verifyEmail({ input });
        match(res.verifyEmail)
          .with({ __typename: 'CurrentUser' }, () => {
            patchCurrentUser({ isEmailVerified: true });
            // The invitations sent to this address are in the lists now
            void queryClient.invalidateQueries();
            addToast({ message: 'Votre adresse est confirmée', variant: 'success' });
            goTo(redirectUrl);
          })
          .with(rejectionPattern, rejection => setError('verificationCode', { message: rejectionMessage(rejection) }))
          .exhaustive();
      } catch (error) {
        setError('verificationCode', { message: errorMessage(error) });
      }
    },
    [verifyEmail, patchCurrentUser, queryClient, addToast, goTo, redirectUrl, setError],
  );

  const isWaiting = user !== undefined && !user.isEmailVerified;

  useEffect(() => {
    if (!code || !isWaiting || linkUsedRef.current) return;
    linkUsedRef.current = true;
    void handleSubmit(onSubmit)();
  }, [code, isWaiting, handleSubmit, onSubmit]);

  const sendAgain = () =>
    void settle(sendEmailVerification({}), {
      success: 'Un nouveau code vient de partir',
      messages: { [BusinessRuleCode.RateLimited]: VERIFICATION_CODE_RATE_LIMITED_MESSAGE },
    });

  const renderForm = (email: string) => (
    <>
      <AuthTitle
        description={
          <>
            Saisissez le code à 6 chiffres envoyé à <strong className="text-foreground">{email}</strong>. Il vous permet
            d'inviter vos proches, de voir vos invitations et de réserver des cadeaux.
          </>
        }
      >
        Confirmez votre adresse
      </AuthTitle>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <TextField
          {...register('verificationCode')}
          label="Code reçu par email"
          placeholder="000000"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus={!code}
          error={!!formErrors.verificationCode}
          helperText={
            formErrors.verificationCode?.message ?? 'Valable 1 heure. Pensez aussi à regarder dans les spams.'
          }
          inputClassName="text-center font-semibold text-xl tracking-[0.4em]"
        />
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Confirmer
        </Button>
        <Button variant="outline" size="lg" fullWidth loading={sending} onClick={sendAgain}>
          Recevoir un nouveau code
        </Button>
      </form>

      <AuthLinks>
        <AuthLinkRow>
          Ce n'est pas votre adresse ? <RouterLink to="/user/profile">La changer</RouterLink>
        </AuthLinkRow>
        <Button variant="link" onClick={() => goTo(laterUrl ?? redirectUrl)}>
          Plus tard
        </Button>
      </AuthLinks>
    </>
  );

  const renderDone = () => (
    <>
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
        <MailCheck aria-hidden className="size-8" />
      </span>
      <AuthTitle>Votre adresse est confirmée</AuthTitle>
      <Button size="lg" fullWidth onClick={() => goTo(redirectUrl)}>
        Continuer
      </Button>
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="bg-brand text-brand-foreground">
        <div className="mx-auto flex h-14 w-full max-w-md items-center px-4">
          <Logo variant="wordmark" tone="dark" height={26} />
        </div>
      </header>
      <PageMain className="mx-auto flex w-full max-w-md flex-1 animate-fade-in-up flex-col gap-6 px-4 pt-8 pb-6 sm:pt-14">
        {match(user)
          .with(undefined, () => <Spinner className="mx-auto" />)
          .with({ isEmailVerified: true }, renderDone)
          .otherwise(({ email }) => renderForm(email))}
      </PageMain>
    </div>
  );
};
