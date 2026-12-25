import type { RootState } from '../../core/store';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { DateTime } from 'luxon';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { match } from 'ts-pattern';
import { z } from 'zod';

import { updateUser as updateUserAction } from '../../core/store/features/userProfileSlice';
import { rejectionMessage, rejectionPattern, useUpdateUserProfileMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { zodRequiredString } from '../../utils/validation';
import { Card } from '../common/Card';
import { WishlistDatePicker } from '../common/DatePicker';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { ThemePicker } from '../ui/theme-toggle';
import { EmailChangeSection } from './EmailChangeSection';

const mapState = (state: RootState) => state.userProfile;

const schema = z.object({
  firstname: zodRequiredString().max(50, '50 caractères maximum'),
  lastname: zodRequiredString().max(50, '50 caractères maximum'),
  birthday: z.custom<DateTime>().nullable(),
});

type FormFields = z.infer<typeof schema>;

export const UserTabInformations = () => {
  const userState = useSelector(mapState);
  const dispatch = useDispatch();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    values: {
      firstname: userState.firstName || '',
      lastname: userState.lastName || '',
      birthday: userState.birthday ? DateTime.fromISO(userState.birthday) : null,
    },
  });

  const { mutateAsync: update } = useUpdateUserProfileMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const onSubmit = async (data: FormFields) => {
    const birthday = data.birthday === null ? undefined : data.birthday.toISODate() || undefined;

    const res = await update({
      input: {
        firstname: data.firstname,
        lastname: data.lastname,
        birthday,
      },
    });

    match(res.updateUserProfile)
      .with({ __typename: 'CurrentUser' }, () => {
        addToast({ message: 'Profil mis à jour', variant: 'info' });

        dispatch(
          updateUserAction({
            firstName: data.firstname,
            lastName: data.lastname,
            birthday,
          }),
        );

        void queryClient.invalidateQueries({ queryKey: ['UserProfileCurrentUser'] });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Card>
        <Loader loading={!userState.isUserLoaded}>
          <Subtitle>Modifier les informations</Subtitle>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                {...register('firstname')}
                autoComplete="off"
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
                autoComplete="off"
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
    </div>
  );
};
