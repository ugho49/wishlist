import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import { z } from 'zod';

import { BusinessRuleCode, rejectionMessage, rejectionPattern, useChangeUserPasswordMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../utils/user-facing-error';
import { zodNewPassword } from '../../utils/validation';
import { Card } from '../common/Card';
import { Subtitle } from '../common/Subtitle';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';

const schema = z.object({
  oldPassword: z.string().min(1, 'Ce champ ne peut pas être vide'),
  newPassword: zodNewPassword(),
});

type FormFields = z.infer<typeof schema>;

export const UserTabPassword = () => {
  const { addToast } = useToast();

  const {
    register,
    handleSubmit,
    reset: resetForm,
    setError,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({ resolver: zodResolver(schema) });

  const { mutateAsync: changePassword } = useChangeUserPasswordMutation();

  const onSubmit = async (data: FormFields) => {
    if (data.oldPassword === data.newPassword) {
      setError('root', { message: "Le nouveau mot de passe doit être différent de l'ancien" });
      return;
    }

    try {
      const res = await changePassword({ input: { oldPassword: data.oldPassword, newPassword: data.newPassword } });
      match(res.changeUserPassword)
        .with({ __typename: 'VoidOutput' }, () => {
          addToast({ message: 'Mot de passe mis à jour', variant: 'success' });
          resetForm();
        })
        .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.WrongOldPassword }, () =>
          setError('oldPassword', { message: "L'ancien mot de passe est incorrect" }),
        )
        .with(rejectionPattern, rejection => setError('root', { message: rejectionMessage(rejection) }))
        .exhaustive();
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  };

  return (
    <Card>
      <Subtitle>Modifier le mot de passe</Subtitle>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {formErrors.root ? <Alert severity="error">{formErrors.root.message}</Alert> : null}

        <div className="grid items-start gap-4 sm:grid-cols-2">
          <TextField
            {...register('oldPassword')}
            label="Ancien mot de passe"
            type="password"
            autoComplete="current-password"
            placeholder="********"
            error={!!formErrors.oldPassword}
            helperText={formErrors.oldPassword?.message}
          />
          <TextField
            {...register('newPassword')}
            label="Nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder="********"
            error={!!formErrors.newPassword}
            helperText={formErrors.newPassword?.message}
          />
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full sm:w-auto sm:self-end">
          <Save />
          Mettre à jour
        </Button>
      </form>
    </Card>
  );
};
