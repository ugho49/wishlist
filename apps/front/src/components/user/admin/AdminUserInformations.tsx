import type { AdminUserDetail } from './admin-user.types';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { INPUT_LIMITS } from '@wishlist/common';
import { Save } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { useAdminUpdateUserProfileMutation, useAdminUserDetailQuery } from '../../../gql';
import { useSettle } from '../../../hooks';
import { zodEmail, zodRequiredString } from '../../../utils/validation';
import { CharsRemaining } from '../../common/CharsRemaining';
import { WishlistDatePicker } from '../../common/DatePicker';
import { formatSignupSource } from '../../onboarding/signup-source';
import { Button } from '../../ui/button';
import { TextField } from '../../ui/field';

const schema = z.object({
  firstname: zodRequiredString(INPUT_LIMITS.personName),
  lastname: zodRequiredString(INPUT_LIMITS.personName),
  email: zodEmail(),
  birthday: z.custom<DateTime>().nullable(),
});

type FormFields = z.infer<typeof schema>;

const toForm = (user: AdminUserDetail): FormFields => ({
  firstname: user.firstName,
  lastname: user.lastName,
  email: user.email,
  birthday: user.birthday ? DateTime.fromISO(user.birthday) : null,
});

type AdminUserInformationsProps = {
  user: AdminUserDetail;
  readOnly: boolean;
};

export const AdminUserInformations = ({ user, readOnly }: AdminUserInformationsProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();

  const values = useMemo(() => toForm(user), [user]);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    values,
    // What is being typed stays when the account is read again.
    resetOptions: { keepDirtyValues: true },
  });
  const [firstname, lastname] = useWatch({ control, name: ['firstname', 'lastname'] });

  const { mutateAsync: updateUser, isPending: loading } = useAdminUpdateUserProfileMutation();
  const disabled = readOnly || loading;

  const onSubmit = async (data: FormFields) => {
    const updated = await settle(
      updateUser({
        userId: user.id,
        input: {
          firstname: data.firstname,
          lastname: data.lastname,
          email: data.email,
          birthday: data.birthday?.toISODate() ?? undefined,
        },
      }),
      { success: 'Profil mis à jour' },
    );
    if (!updated) return;

    reset(data);
    void queryClient.invalidateQueries({ queryKey: useAdminUserDetailQuery.getKey({ userId: user.id }) });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 md:grid-cols-2 md:gap-6">
      <TextField
        {...register('firstname')}
        autoComplete="off"
        label="Prénom"
        disabled={disabled}
        placeholder="John"
        error={!!errors.firstname}
        helperText={errors.firstname?.message || <CharsRemaining max={INPUT_LIMITS.personName} value={firstname} />}
      />
      <TextField
        {...register('lastname')}
        autoComplete="off"
        label="Nom"
        disabled={disabled}
        placeholder="Doe"
        error={!!errors.lastname}
        helperText={errors.lastname?.message || <CharsRemaining max={INPUT_LIMITS.personName} value={lastname} />}
      />
      <TextField
        {...register('email')}
        label="Email"
        type="email"
        autoComplete="off"
        disabled={disabled}
        placeholder="john@doe.fr"
        error={!!errors.email}
        helperText={errors.email?.message}
      />
      <Controller
        control={control}
        name="birthday"
        render={({ field }) => (
          <WishlistDatePicker
            label="Date de naissance"
            value={field.value}
            inputRef={field.ref}
            disabled={disabled}
            onChange={field.onChange}
            disableFuture
          />
        )}
      />
      <TextField
        label="Comment le site a été connu"
        value={formatSignupSource(user.signupSource, user.signupSourceDetail)}
        className="md:col-span-2"
        disabled
      />

      {!readOnly && (
        <Button type="submit" loading={loading} className="md:col-span-2 md:justify-self-start">
          <Save /> Mettre à jour
        </Button>
      )}
    </form>
  );
};
