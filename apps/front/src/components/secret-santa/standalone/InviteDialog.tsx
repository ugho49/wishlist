import type { SecretSantaForm } from './secret-santa-draft';
import type { StandaloneSecretSantaActions } from './useStandaloneSecretSantaActions';

import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '../../ui/button';
import { Dialog } from '../../ui/dialog';
import { ParticipantRows } from './ParticipantRows';
import { emptyParticipant, secretSantaFormSchema } from './secret-santa-draft';

const schema = secretSantaFormSchema
  .pick({ participants: true })
  .refine(({ participants }) => participants.some(({ email }) => email), {
    path: ['participants', 0, 'email'],
    message: 'Email manquant',
  });

type InviteForm = Pick<SecretSantaForm, 'participants'>;

type InviteDialogProps = {
  onClose: () => void;
  actions: StandaloneSecretSantaActions;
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
    if (await actions.invite(form.participants)) onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Inviter par email"
      description="Ils reçoivent un email, puis leur tirage. Pas besoin de compte."
      footer={
        <Button type="submit" form={formId} loading={isSubmitting}>
          Envoyer les invitations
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
