import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Mail, X } from 'lucide-react';
import { useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { OPTIONAL_QUERY } from '../../core/query-client';
import {
  type UserPendingEmailChangeQuery,
  useCancelUserEmailChangeMutation,
  useRequestUserEmailChangeMutation,
  useUserPendingEmailChangeQuery,
  useUserProfileCurrentUserQuery,
} from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { zodEmail } from '../../utils/validation';
import { Loader } from '../common/Loader';
import { QueryErrorAlert } from '../common/QueryErrorAlert';
import { Subtitle } from '../common/Subtitle';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';

const schema = z.object({
  newEmail: zodEmail(),
});

type FormFields = z.infer<typeof schema>;

export const EmailChangeSection = () => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const titleRef = useRef<HTMLHeadingElement>(null);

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
  const { mutateAsync: cancelEmailChange, isPending: cancelling } = useCancelUserEmailChangeMutation();

  const expiresAt = pendingChange ? new Date(pendingChange.expiredAt).toLocaleString('fr-FR') : undefined;

  const refreshPendingChange = () =>
    queryClient.invalidateQueries({ queryKey: [useUserPendingEmailChangeQuery.rootKey] });

  const onSubmit = async (data: FormFields) => {
    const requested = await settle(requestEmailChange({ input: { newEmail: data.newEmail } }), {
      success:
        'Un email de confirmation a été envoyé à votre nouvelle adresse. Vérifiez votre boîte de réception pour confirmer le changement.',
    });
    if (requested) reset();

    // Refused because another tab asked for one: show it, with its button to cancel
    void refreshPendingChange();
  };

  const onCancel = async () => {
    const cancelled = await settle(cancelEmailChange({}), {
      success: "Changement d'email annulé",
      messages: { NotFoundRejection: "Ce changement n'est plus en attente : il a déjà été confirmé ou a expiré" },
    });

    if (cancelled) {
      queryClient.setQueryData<UserPendingEmailChangeQuery>(useUserPendingEmailChangeQuery.getKey(), {
        pendingEmailChange: null,
      });
      // The button that was pressed is gone
      titleRef.current?.focus();
    } else {
      // Confirmed in the meantime, the profile has another email
      void queryClient.invalidateQueries({ queryKey: [useUserProfileCurrentUserQuery.rootKey] });
    }
    void refreshPendingChange();
  };

  return (
    <Loader loading={loadingPendingChange}>
      <Subtitle ref={titleRef} tabIndex={-1}>
        Changer d'adresse email
      </Subtitle>
      <QueryErrorAlert query={pendingChangeQuery} className="mb-4" />

      {pendingChange ? (
        <Alert title="Changement d'email en attente">
          Un email de confirmation a été envoyé à <strong className="break-words">{pendingChange.newEmail}</strong>.
          Vérifiez votre boîte de réception et cliquez sur le lien de confirmation avant <strong>{expiresAt}</strong>.
          <Button
            variant="outline"
            size="sm"
            loading={cancelling}
            onClick={() => void onCancel()}
            className="mt-3 flex h-10"
          >
            <X />
            Annuler le changement
          </Button>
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
