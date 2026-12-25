import type { WelcomeProfileForm } from './welcome-profile';

import { zodResolver } from '@hookform/resolvers/zod';
import { DateTime } from 'luxon';
import { RadioGroup } from 'radix-ui';
import { useEffect, useId } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { OnboardingService } from '../../core/services/onboarding.service';
import { SignupSource } from '../../gql';
import { useCurrentUserId } from '../../hooks/useCurrentUserId';
import { Card } from '../common/Card';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { ProfilePictureButton } from '../user/ProfilePictureButton';
import { signupSourceOptions } from './signup-source';
import { useSaveWelcomeProfile } from './useSaveWelcomeProfile';
import { SOURCE_DETAIL_MAX, welcomeProfileSchema } from './welcome-profile';

export type WelcomeProfileStepProps = {
  /** Names where the button leads. */
  action: string;
  onDone: () => void;
};

export const WelcomeProfileStep = ({ action, onDone }: WelcomeProfileStepProps) => {
  const save = useSaveWelcomeProfile();
  const userId = useCurrentUserId();
  const sourceLabelId = useId();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WelcomeProfileForm>({
    resolver: zodResolver(welcomeProfileSchema),
    defaultValues: { birthday: '', source: null, detail: '' },
  });
  const source = useWatch({ control, name: 'source' });

  // Asked here: the prompt of the app would ask again
  useEffect(() => {
    if (userId) new OnboardingService(userId).markSetProfilePictureAsShown();
  }, [userId]);

  const onSubmit = async (form: WelcomeProfileForm) => {
    if (await save(form)) onDone();
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col gap-6">
      <Card asChild className="flex flex-col gap-5">
        <section>
          <div className="flex items-center gap-4">
            <ProfilePictureButton compact size="72px" />
            <div>
              <h2 className="font-semibold text-base">Votre photo</h2>
              <p className="text-muted-foreground text-sm">Pour que vos proches vous reconnaissent.</p>
            </div>
          </div>

          <TextField
            {...register('birthday')}
            type="date"
            max={DateTime.now().toISODate()}
            autoComplete="bday"
            label="Votre date de naissance"
            error={!!errors.birthday}
            helperText={errors.birthday?.message ?? 'Un email vous aide à préparer votre anniversaire, 30 jours avant.'}
          />

          <div className="flex flex-col gap-2">
            <p id={sourceLabelId} className="font-medium text-sm">
              Comment nous avez-vous connus ?
            </p>
            <Controller
              control={control}
              name="source"
              render={({ field }) => (
                <RadioGroup.Root
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  aria-labelledby={sourceLabelId}
                  className="flex flex-wrap gap-2"
                >
                  {signupSourceOptions.map(option => (
                    <RadioGroup.Item
                      key={option.value}
                      value={option.value}
                      className="h-10 cursor-pointer rounded-full border bg-card px-4 font-medium text-sm transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                    >
                      {option.label}
                    </RadioGroup.Item>
                  ))}
                </RadioGroup.Root>
              )}
            />
            {source === SignupSource.Other ? (
              <TextField
                {...register('detail')}
                aria-label="Précisez"
                placeholder="Un article, une affiche…"
                maxLength={SOURCE_DETAIL_MAX}
                error={!!errors.detail}
                helperText={errors.detail?.message}
              />
            ) : null}
          </div>
        </section>
      </Card>

      <div className="mt-auto flex flex-col gap-1">
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          {action}
        </Button>
        <Button variant="ghost" fullWidth disabled={isSubmitting} onClick={onDone}>
          Passer
        </Button>
      </div>
    </form>
  );
};
