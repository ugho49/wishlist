import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { TextareaField } from '../ui/field';
import { BudgetField } from './BudgetField';
import { budgetSchema, toBudget } from './budget';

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
  budget: budgetSchema,
  description: z.string().trim().max(2000, '2000 caractères maximum'),
});

type FormFields = z.infer<typeof schema>;

export type EditSecretSantaFormDialogProps = {
  open: boolean;
  title: string;
  saveButtonText: string;
  input: SecretSantaFormValues;
  /** Answers whether it was saved: otherwise the dialog stays open, still filled. */
  handleSubmit: (output: SecretSantaFormInput) => Promise<boolean>;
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
    control,
    handleSubmit: handleFormSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    values: { budget: input.budget ? String(input.budget) : '', description: input.description ?? '' },
    // The page refreshes on its own: never over what is being typed
    resetOptions: { keepDirtyValues: true },
  });

  const onClose = () => {
    reset();
    handleClose();
  };

  const onSubmit = async ({ budget, description }: FormFields) => {
    const saved = await handleSubmit({ budget: toBudget(budget), description: description || undefined });
    if (saved) onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description="Toutes les valeurs sont optionnelles"
      footer={
        <Button type="submit" form={formId} size="lg" fullWidth loading={isSubmitting}>
          <Save />
          {saveButtonText}
        </Button>
      }
    >
      <form id={formId} onSubmit={handleFormSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Controller
          control={control}
          name="budget"
          render={({ field }) => (
            <BudgetField value={field.value} onChange={field.onChange} error={errors.budget?.message} />
          )}
        />

        <TextareaField
          {...register('description')}
          label="Description"
          autoComplete="off"
          placeholder="Une petite description à mettre dans le mail lors du tirage..."
          error={!!errors.description}
          helperText={errors.description?.message}
        />

        <p className="text-muted-foreground text-sm leading-relaxed">
          Vous pourrez encore tout changer jusqu'au tirage. Les participants recevront alors ces informations par mail.
        </p>
      </form>
    </Dialog>
  );
};
