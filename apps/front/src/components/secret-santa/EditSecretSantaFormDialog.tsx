import type { SecretSantaSettings, SecretSantaSettingsForm } from './secret-santa-settings';

import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useId } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { SecretSantaSettingsFields } from './SecretSantaSettingsFields';
import { secretSantaSettingsSchema, toSettings, toSettingsForm } from './secret-santa-settings';

export type EditSecretSantaFormDialogProps = {
  open: boolean;
  title: string;
  saveButtonText: string;
  // A GraphQL object has `null` for what was never filled
  input: { budget?: number | null; description?: string | null };
  /** Answers whether it was saved: otherwise the dialog stays open, still filled. */
  handleSubmit: (output: SecretSantaSettings) => Promise<boolean>;
  handleClose: () => void;
};

export const EditSecretSantaFormDialog = ({
  open,
  input,
  title,
  saveButtonText,
  handleSubmit,
  handleClose,
}: EditSecretSantaFormDialogProps) => {
  const formId = useId();
  const form = useForm<SecretSantaSettingsForm>({
    resolver: zodResolver(secretSantaSettingsSchema),
    values: toSettingsForm(input),
    // The page refreshes on its own: never over what is being typed
    resetOptions: { keepDirtyValues: true },
  });

  const onClose = () => {
    form.reset();
    handleClose();
  };

  const onSubmit = async (values: SecretSantaSettingsForm) => {
    if (await handleSubmit(toSettings(values))) onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description="Toutes les valeurs sont optionnelles"
      footer={
        <Button type="submit" form={formId} size="lg" fullWidth loading={form.formState.isSubmitting}>
          <Save />
          {saveButtonText}
        </Button>
      }
    >
      <form id={formId} onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <FormProvider {...form}>
          <SecretSantaSettingsFields />
        </FormProvider>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Vous pourrez encore tout changer jusqu'au tirage. Les participants recevront alors ces informations par mail.
        </p>
      </form>
    </Dialog>
  );
};
