import type { z } from 'zod';
import type { StandaloneSecretSantaActions } from './useStandaloneSecretSantaActions';

import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { Button } from '../../ui/button';
import { Dialog } from '../../ui/dialog';
import { TextField } from '../../ui/field';
import { SecretSantaSettingsFields } from '../SecretSantaSettingsFields';
import { toSettings, toSettingsForm } from '../secret-santa-settings';
import { secretSantaFormSchema, today } from './secret-santa-draft';

const schema = secretSantaFormSchema.pick({ title: true, eventDate: true, budget: true, description: true });

type SettingsForm = z.infer<typeof schema>;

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
  const form = useForm<SettingsForm>({
    resolver: zodResolver(schema),
    defaultValues: { title, eventDate: eventDate.slice(0, 10), ...toSettingsForm({ budget, description }) },
  });
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;

  const onSubmit = async (values: SettingsForm) => {
    const { title: newTitle, eventDate: newDate } = values;
    const saved = await actions.updateSettings({ title: newTitle, eventDate: newDate, icon, ...toSettings(values) });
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
      <form id={formId} noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <TextField {...register('title')} label="Nom" error={!!errors.title} helperText={errors.title?.message} />
        <TextField
          {...register('eventDate')}
          type="date"
          min={today()}
          label="Jour de l'échange des cadeaux"
          error={!!errors.eventDate}
          helperText={errors.eventDate?.message}
        />
        <FormProvider {...form}>
          <SecretSantaSettingsFields />
        </FormProvider>
      </form>
    </Dialog>
  );
};
