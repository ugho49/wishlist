import type { SecretSantaSettingsForm } from './secret-santa-settings';

import { Controller, useFormContext } from 'react-hook-form';

import { TextareaField } from '../ui/field';
import { BudgetField } from './BudgetField';

/** What the participants read with their draw, in a form that has at least these two fields. */
export const SecretSantaSettingsFields = () => {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<SecretSantaSettingsForm>();

  return (
    <>
      <Controller
        control={control}
        name="budget"
        render={({ field }) => (
          <BudgetField value={field.value} onChange={field.onChange} error={errors.budget?.message} />
        )}
      />
      <TextareaField
        {...register('description')}
        label="Un mot pour les participants"
        autoComplete="off"
        placeholder="Rendez-vous chez Mamie à 19 h, cadeaux faits main bienvenus !"
        error={!!errors.description}
        helperText={errors.description?.message}
      />
    </>
  );
};
