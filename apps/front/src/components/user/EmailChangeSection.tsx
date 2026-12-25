import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { OPTIONAL_QUERY } from '../../core/query-client';
import { useRequestUserEmailChangeMutation, useUserPendingEmailChangeQuery } from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { Loader } from '../common/Loader';
import { QueryErrorAlert } from '../common/QueryErrorAlert';
import { Subtitle } from '../common/Subtitle';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';

const schema = z.object({
  newEmail: z.email('Email invalide').min(1, 'Email requis').max(200, '200 caractères maximum'),
});

type FormFields = z.infer<typeof schema>;

export const EmailChangeSection = () => {
  const settle = useSettle();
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

  const pendingChangeQuery = useUserPendingEmailChangeQuery(undefined, {
    ...OPTIONAL_QUERY,
    select: d => (d.pendingEmailChange?.__typename === 'PendingEmailChange' ? d.pendingEmailChange : undefined),
  });

  const { data: pendingChange, isLoading: loadingPendingChange } = pendingChangeQuery;

  const { mutateAsync: requestEmailChange } = useRequestUserEmailChangeMutation();

  const expiresAt = pendingChange ? new Date(pendingChange.expiredAt).toLocaleString('fr-FR') : undefined;

  const onSubmit = async (data: FormFields) => {
    const requested = await settle(requestEmailChange({ input: { newEmail: data.newEmail } }), {
      success:
        'Un email de confirmation a été envoyé à votre nouvelle adresse. Vérifiez votre boîte de réception pour confirmer le changement.',
    });
    if (!requested) return;

    reset();
    void queryClient.invalidateQueries({ queryKey: [useUserPendingEmailChangeQuery.rootKey] });
  };

  return (
    <Loader loading={loadingPendingChange}>
      <Subtitle>Changer d'adresse email</Subtitle>
      <QueryErrorAlert query={pendingChangeQuery} className="mb-4" />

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
