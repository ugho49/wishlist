import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import { z } from 'zod';

import {
  rejectionMessage,
  rejectionPattern,
  useRequestUserEmailChangeMutation,
  useUserPendingEmailChangeQuery,
} from '../../gql';
import { useToast } from '../../hooks/useToast';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';

const schema = z.object({
  newEmail: z.email('Email invalide').min(1, 'Email requis').max(200, '200 caractères maximum'),
});

type FormFields = z.infer<typeof schema>;

export const EmailChangeSection = () => {
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      newEmail: '',
    },
  });

  const { data: pendingChange, isLoading: loadingPendingChange } = useUserPendingEmailChangeQuery(undefined, {
    select: d => (d.pendingEmailChange?.__typename === 'PendingEmailChange' ? d.pendingEmailChange : undefined),
  });

  const { mutateAsync: requestEmailChange } = useRequestUserEmailChangeMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const expiresAt = pendingChange ? new Date(pendingChange.expiredAt).toLocaleString('fr-FR') : undefined;

  const onSubmit = async (data: FormFields) => {
    const res = await requestEmailChange({ input: { newEmail: data.newEmail } });

    match(res.requestEmailChange)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({
          message:
            'Un email de confirmation a été envoyé à votre nouvelle adresse. Vérifiez votre boîte de réception pour confirmer le changement.',
          variant: 'success',
        });
        reset();
        void queryClient.invalidateQueries({ queryKey: ['UserPendingEmailChange'] });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <Loader loading={loadingPendingChange}>
      <Subtitle>Changer d'adresse email</Subtitle>

      {pendingChange ? (
        <Alert title="Changement d'email en attente">
          Un email de confirmation a été envoyé à <strong className="break-words">{pendingChange.newEmail}</strong>.
          Vérifiez votre boîte de réception et cliquez sur le lien de confirmation avant <strong>{expiresAt}</strong>.
        </Alert>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <p className="text-muted-foreground text-sm leading-relaxed">
            Pour changer votre adresse email, entrez votre nouvelle adresse ci-dessous. Un email de confirmation sera
            envoyé à cette nouvelle adresse.
          </p>

          <TextField
            {...register('newEmail')}
            label="Nouvelle adresse email"
            type="email"
            placeholder="nouvel-email@exemple.com"
            autoComplete="email"
            error={!!formErrors.newEmail}
            helperText={formErrors.newEmail?.message}
          />

          <Button type="submit" variant="outline" loading={isSubmitting} className="w-full sm:w-auto sm:self-end">
            <Mail />
            Demander le changement
          </Button>
        </form>
      )}
    </Loader>
  );
};
