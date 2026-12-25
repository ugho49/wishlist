import type { SecretSantaForm } from './secret-santa-draft';
import type { StandaloneSecretSantaActions } from './useStandaloneSecretSantaActions';

import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { Button } from '../../ui/button';
import { Dialog } from '../../ui/dialog';
import { TextareaField, TextField } from '../../ui/field';
import { BudgetField } from '../BudgetField';
import { toBudget } from '../budget';
import { secretSantaFormSchema, today } from './secret-santa-draft';

const schema = secretSantaFormSchema.pick({ title: true, eventDate: true, budget: true, description: true });

type SettingsForm = Pick<SecretSantaForm, 'title' | 'eventDate' | 'budget' | 'description'>;

type SettingsDialogProps = {
  title: string;
  eventDate: string;
  icon?: string;
  budget?: number | null;
  description?: string | null;
  onClose: () => void;
  actions: StandaloneSecretSantaActions;
};

export const SettingsDialog = ({
  title,
  eventDate,
  icon,
  budget,
  description,
  onClose,
  actions,
}: SettingsDialogProps) => {
  const formId = useId();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SettingsForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      title,
      eventDate: eventDate.slice(0, 10),
      budget: budget ? String(budget) : '',
      description: description ?? '',
    },
  });

  const onSubmit = async (form: SettingsForm) => {
    const saved = await actions.updateSettings({
      title: form.title,
      eventDate: form.eventDate,
      icon,
      budget: toBudget(form.budget),
      description: form.description || undefined,
    });
    if (saved) onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Modifier le Secret Santa"
      footer={
        <Button type="submit" form={formId} loading={isSubmitting}>
          Enregistrer
        </Button>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <TextField {...register('title')} label="Nom" error={!!errors.title} helperText={errors.title?.message} />
        <TextField
          {...register('eventDate')}
          type="date"
          min={today()}
          label="Jour de l'échange des cadeaux"
          error={!!errors.eventDate}
          helperText={errors.eventDate?.message}
        />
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
          error={!!errors.description}
          helperText={errors.description?.message}
        />
      </form>
    </Dialog>
  );
};
