import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import { z } from 'zod';

import { rejectionMessage, rejectionPattern, useAuthResetPasswordMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { RouterLink } from '../common/RouterLink';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { AuthLinkRow, AuthLinks, AuthTitle } from './AuthLayout';

const schema = z
  .object({
    password: z.string().min(8, '8 caractères minimum').max(50, '50 caractères maximum'),
    confirmPassword: z.string().min(1, 'Veuillez confirmer votre mot de passe'),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

type FormFields = z.infer<typeof schema>;

export const RenewForgotPasswordPage = () => {
  const { email, token } = useSearch({ from: '/_anonymous-with-layout/forgot-password/renew' });
  const { addToast } = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({ resolver: zodResolver(schema) });

  const { mutateAsync: resetPassword } = useAuthResetPasswordMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const onSubmit = async (data: FormFields) => {
    const res = await resetPassword({
      input: {
        email,
        token,
        newPassword: data.password,
      },
    });
    match(res.resetPassword)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({
          message: 'Le mot de passe à été réinitialisé avec succès. Vous pouvez maintenant vous connecter.',
          variant: 'success',
        });
        void navigate({ to: '/login', search: { email } });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  if (!email || !token) {
    return (
      <div className="flex flex-col items-center gap-6">
        <AuthTitle>Cette URL n'est pas valide</AuthTitle>
        <Button asChild size="lg" fullWidth>
          <Link to="/forgot-password">Demander un nouveau lien</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <AuthTitle
        description={
          <>
            Vous êtes en train de définir un nouveau mot de passe pour{' '}
            <strong className="text-foreground">{email}</strong>
          </>
        }
      >
        Changer de mot de passe
      </AuthTitle>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <TextField
          {...register('password')}
          label="Nouveau mot de passe"
          placeholder="Un super mot de passe"
          type="password"
          autoComplete="new-password"
          autoFocus
          error={!!formErrors.password}
          helperText={formErrors.password?.message}
        />

        <TextField
          {...register('confirmPassword')}
          label="Confirmer le mot de passe"
          placeholder="Confirmez votre mot de passe"
          type="password"
          autoComplete="new-password"
          error={!!formErrors.confirmPassword}
          helperText={formErrors.confirmPassword?.message}
        />

        <Button type="submit" size="lg" fullWidth loading={isSubmitting} className="mt-2">
          <Save />
          Changer mon mot de passe
        </Button>
      </form>

      <AuthLinks>
        <AuthLinkRow>
          Déjà inscrit ?<RouterLink to="/login">Me connecter</RouterLink>
        </AuthLinkRow>
      </AuthLinks>
    </div>
  );
};
