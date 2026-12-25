import type { SecretSantaActions } from '../useSecretSantaActions';
import type { SecretSantaForm } from './secret-santa-draft';

import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '../../ui/button';
import { Dialog } from '../../ui/dialog';
import { ParticipantRows } from './ParticipantRows';
import { emptyParticipant, secretSantaFormSchema, toParticipants } from './secret-santa-draft';

const schema = secretSantaFormSchema
  .pick({ participants: true })
  .refine(({ participants }) => participants.some(({ email }) => email), {
    path: ['participants', 0, 'email'],
    message: 'Email manquant',
  });

type InviteForm = Pick<SecretSantaForm, 'participants'>;

type InviteDialogProps = {
  onClose: () => void;
  actions: SecretSantaActions;
};

export const InviteDialog = ({ onClose, actions }: InviteDialogProps) => {
  const formId = useId();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<InviteForm>({
    resolver: zodResolver(schema),
    defaultValues: { participants: [emptyParticipant()] },
  });
  const participants = useFieldArray({ control, name: 'participants' });

  const onSubmit = async (form: InviteForm) => {
    if (await actions.invite(toParticipants(form.participants))) onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Ajouter par email"
      description="Ils recevront leur tirage par email, le jour où vous le lancez. Pas besoin de compte."
      footer={
        <Button type="submit" form={formId} loading={isSubmitting}>
          Ajouter
        </Button>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit(onSubmit)}>
        <ParticipantRows
          rows={participants.fields}
          register={register}
          errors={errors}
          onAdd={participants.append}
          onRemove={participants.remove}
        />
      </form>
    </Dialog>
  );
};
