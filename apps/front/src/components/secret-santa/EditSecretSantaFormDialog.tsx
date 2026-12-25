import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { TextareaField, TextField } from '../ui/field';

export type SecretSantaFormInput = {
  budget?: number;
  description?: string;
};

// The current values fed into the dialog may come straight from a GraphQL
// object where nullable fields are `null` rather than `undefined`.
export type SecretSantaFormValues = {
  budget?: number | null;
  description?: string | null;
};

const schema = z.object({
  budget: z
    .number()
    .gt(0, 'Le budget doit être supérieur à 0')
    .optional()
    .or(z.nan().transform(() => undefined)),
  description: z
    .string()
    .max(2000, 'Nombre de caractères maximum 2000')
    .transform(v => (v === '' ? undefined : v))
    .optional(),
});

type FormFields = z.infer<typeof schema>;

export type EditSecretSantaFormDialogProps = {
  open: boolean;
  title: string;
  saveButtonText: string;
  input: SecretSantaFormValues;
  handleSubmit: (output: SecretSantaFormInput) => void;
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
  const {
    register,
    handleSubmit: handleFormSubmit,
    formState: { errors: formErrors },
    setValue,
    reset,
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      budget: input.budget ?? undefined,
      description: input.description ?? undefined,
    },
  });

  const onSubmit = (data: FormFields) => {
    handleSubmit({
      budget: data.budget ?? undefined,
      description: data.description ?? undefined,
    });
  };

  const onClose = () => {
    reset();
    handleClose();
  };

  useEffect(() => {
    if (!input) return;

    setValue('description', input.description ?? undefined);
    setValue('budget', input.budget ?? undefined);
  }, [input]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description="Toutes les valeurs sont optionnelles"
      footer={
        <Button type="submit" form={formId} size="lg" fullWidth>
          <Save />
          {saveButtonText}
        </Button>
      }
    >
      <form id={formId} onSubmit={handleFormSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <TextField
          {...register('budget', { valueAsNumber: true })}
          label="Budget Max (€)"
          type="number"
          inputMode="numeric"
          placeholder="Budget Max"
          error={!!formErrors.budget}
          helperText={formErrors.budget?.message}
        />

        <TextareaField
          {...register('description')}
          label="Description"
          autoComplete="off"
          placeholder="Une petite description à mettre dans le mail lors du tirage..."
          error={!!formErrors.description}
          helperText={formErrors.description?.message}
        />

        <p className="text-muted-foreground text-sm leading-relaxed">
          Vous pouvez modifier le budget maximum et la description de votre secret santa. Ces informations seront
          transmises aux participants par mail lors de la révélation des tirages.
        </p>

        <Alert severity="warning" title="Ces valeurs ne pourront plus être modifiées après le tirage">
          Une fois le tirage effectué, les valeurs de budget et de description seront figées et ne pourront plus être
          modifiées. Vous devrez alors annuler le tirage pour pouvoir les modifier.
        </Alert>
      </form>
    </Dialog>
  );
};
