import { zodResolver } from '@hookform/resolvers/zod';
import { INPUT_LIMITS } from '@wishlist/common';
import { Save } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { useUpdateUserProfileMutation } from '../../gql';
import { useCurrentUser, usePatchCurrentUser } from '../../hooks/useCurrentUser';
import { useSettle } from '../../hooks/useSettle';
import { zodRequiredString } from '../../utils/validation';
import { Card } from '../common/Card';
import { WishlistDatePicker } from '../common/DatePicker';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { ThemePicker } from '../ui/theme-toggle';
import { DeleteAccountSection } from './DeleteAccountSection';
import { EmailChangeSection } from './EmailChangeSection';

const schema = z.object({
  firstname: zodRequiredString(INPUT_LIMITS.personName),
  lastname: zodRequiredString(INPUT_LIMITS.personName),
  birthday: z.custom<DateTime>().nullable(),
});

type FormFields = z.infer<typeof schema>;

export const UserTabInformations = () => {
  const user = useCurrentUser();
  const patchCurrentUser = usePatchCurrentUser();
  const settle = useSettle();

  const values = useMemo(
    () => ({
      firstname: user?.firstName ?? '',
      lastname: user?.lastName ?? '',
      birthday: user?.birthday ? DateTime.fromISO(user.birthday) : null,
    }),
    [user],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    values,
    // The profile is loaded again on its own: never over what is being typed
    resetOptions: { keepDirtyValues: true },
  });

  const { mutateAsync: update } = useUpdateUserProfileMutation();

  const onSubmit = async (data: FormFields) => {
    const birthday = data.birthday === null ? undefined : data.birthday.toISODate() || undefined;

    const updated = await settle(
      update({
        input: {
          firstname: data.firstname,
          lastname: data.lastname,
          birthday,
        },
      }),
      { success: 'Profil mis à jour' },
    );
    if (!updated) return;
    const { firstName, lastName, birthday: savedBirthday } = updated;

    reset(data);
    patchCurrentUser({ firstName, lastName, birthday: savedBirthday });
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Card>
        <Loader loading={!user}>
          <Subtitle>Modifier les informations</Subtitle>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                {...register('firstname')}
                autoComplete="given-name"
                label="Prénom"
                required
                placeholder="John"
                error={!!formErrors.firstname}
                helperText={formErrors.firstname?.message}
              />
              <TextField
                {...register('lastname')}
                label="Nom"
                required
                autoComplete="family-name"
                placeholder="Doe"
                error={!!formErrors.lastname}
                helperText={formErrors.lastname?.message}
              />
            </div>

            <Controller
              control={control}
              name="birthday"
              render={({ field }) => (
                <WishlistDatePicker
                  label="Date de naissance"
                  value={field.value}
                  inputRef={field.ref}
                  disabled={field.disabled}
                  referenceDate={DateTime.now().minus({ year: 30 })}
                  onChange={date => field.onChange(date)}
                  disableFuture
                />
              )}
            />

            <Button type="submit" loading={isSubmitting} className="w-full sm:w-auto sm:self-end">
              <Save />
              Mettre à jour
            </Button>
          </form>
        </Loader>
      </Card>

      <Card>
        <Subtitle>Apparence</Subtitle>
        <p className="mb-4 text-muted-foreground text-sm leading-relaxed">
          Choisissez un thème, ou laissez Wishlist suivre le réglage de votre appareil.
        </p>
        <ThemePicker className="sm:max-w-md [&>button]:h-10" />
      </Card>

      <Card>
        <EmailChangeSection />
      </Card>

      <Card>
        <DeleteAccountSection />
      </Card>
    </div>
  );
};
