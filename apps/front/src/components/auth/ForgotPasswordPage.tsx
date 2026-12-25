import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import { z } from 'zod';

import { BusinessRuleCode, rejectionMessage, rejectionPattern, useAuthSendResetPasswordEmailMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { RouterLink } from '../common/RouterLink';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { AuthLinkRow, AuthLinks, AuthTitle } from './AuthLayout';
import { RESET_PASSWORD_EMAIL_SENT_MESSAGE, RESET_PASSWORD_RATE_LIMITED_MESSAGE } from './auth.messages';

const schema = z.object({
  email: z.email('Email invalide').max(200, '200 caractères maximum'),
});

type FormFields = z.infer<typeof schema>;

export const ForgotPasswordPage = () => {
  const { addToast } = useToast();
  const [resetCodeSent, setResetCodeSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({ resolver: zodResolver(schema) });

  const { mutateAsync: sendResetPasswordEmail } = useAuthSendResetPasswordEmailMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const onSubmit = async (data: FormFields) => {
    const res = await sendResetPasswordEmail({ input: data });
    match(res.sendResetPasswordEmail)
      .with({ __typename: 'VoidOutput' }, () => {
        setResetCodeSent(true);
        addToast({ message: RESET_PASSWORD_EMAIL_SENT_MESSAGE, variant: 'info' });
      })
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited }, () =>
        addToast({ message: RESET_PASSWORD_RATE_LIMITED_MESSAGE, variant: 'error' }),
      )
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <div className="flex flex-col gap-6">
      {resetCodeSent ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
            <MailCheck aria-hidden className="size-8" />
          </span>
          <p className="leading-relaxed">
            Si un compte existe pour cette adresse, un email 📩 vient de vous être envoyé pour réinitialiser le mot de
            passe. Allez regarder dans votre boîte mail 😊
          </p>
          <p className="text-muted-foreground text-sm">(Pensez aussi à regarder dans les spams)</p>
        </div>
      ) : (
        <>
          <AuthTitle description="Entrez l'email que vous avez utilisé lors de l'inscription.">
            Mot de passe oublié
          </AuthTitle>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <TextField
              {...register('email')}
              type="email"
              label="Email"
              placeholder="votre@email.com"
              autoComplete="email"
              autoFocus
              error={!!formErrors.email}
              helperText={formErrors.email?.message}
            />

            <Button type="submit" size="lg" fullWidth loading={isSubmitting} className="mt-2">
              <Mail />
              Réinitialisez mon mot de passe
            </Button>
          </form>
        </>
      )}

      <AuthLinks>
        <AuthLinkRow>
          Déjà inscrit ?<RouterLink to="/login">Me connecter</RouterLink>
        </AuthLinkRow>
      </AuthLinks>
    </div>
  );
};
