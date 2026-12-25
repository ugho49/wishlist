import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { BusinessRuleCode, useAuthSendResetPasswordEmailMutation } from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { useStepFocus } from '../../hooks/useStepFocus';
import { zodEmail } from '../../utils/validation';
import { RouterLink } from '../common/RouterLink';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { AuthLinkRow, AuthLinks, AuthTitle } from './AuthLayout';
import { RESET_PASSWORD_EMAIL_SENT_MESSAGE, RESET_PASSWORD_RATE_LIMITED_MESSAGE } from './auth.messages';

const schema = z.object({
  email: zodEmail(),
});

type FormFields = z.infer<typeof schema>;

export const ForgotPasswordPage = () => {
  const settle = useSettle();
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const sentRef = useStepFocus<HTMLParagraphElement>(resetCodeSent ? 'sent' : 'email');

  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({ resolver: zodResolver(schema) });

  const { mutateAsync: sendResetPasswordEmail } = useAuthSendResetPasswordEmailMutation();

  const onSubmit = async (data: FormFields) => {
    const sent = await settle(sendResetPasswordEmail({ input: data }), {
      success: RESET_PASSWORD_EMAIL_SENT_MESSAGE,
      messages: { [BusinessRuleCode.RateLimited]: RESET_PASSWORD_RATE_LIMITED_MESSAGE },
    });
    if (!sent) return;

    setResetCodeSent(true);
  };

  return (
    <div className="flex flex-col gap-6">
      {resetCodeSent ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
            <MailCheck aria-hidden className="size-8" />
          </span>
          <p ref={sentRef} tabIndex={-1} className="leading-relaxed outline-none">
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
