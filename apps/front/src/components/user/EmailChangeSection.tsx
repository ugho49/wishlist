import type { CurrentUser } from '../../hooks/useCurrentUser';

import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useRef } from 'react';

import { OPTIONAL_QUERY } from '../../core/query-client';
import {
  UserAccountProvider,
  type UserPendingEmailChangeQuery,
  useCancelUserEmailChangeMutation,
  useUserPendingEmailChangeQuery,
  useUserProfileCurrentUserQuery,
} from '../../gql';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useSettle } from '../../hooks/useSettle';
import { Loader } from '../common/Loader';
import { QueryErrorAlert } from '../common/QueryErrorAlert';
import { Subtitle } from '../common/Subtitle';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { EmailChangeForm } from './EmailChangeForm';

/** The API wants the password of an account that has one, even when Google is linked. */
function proofOf(user: CurrentUser | undefined) {
  if (user?.hasPassword) return 'password';
  return user?.accounts?.some(({ provider }) => provider === UserAccountProvider.Google) ? 'google' : undefined;
}

export const EmailChangeSection = () => {
  const queryClient = useQueryClient();
  const settle = useSettle();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const user = useCurrentUser();

  const pendingChangeQuery = useUserPendingEmailChangeQuery(undefined, {
    ...OPTIONAL_QUERY,
    select: d => (d.pendingEmailChange?.__typename === 'PendingEmailChange' ? d.pendingEmailChange : undefined),
  });

  const { data: pendingChange, isLoading: loadingPendingChange } = pendingChangeQuery;

  const { mutateAsync: cancelEmailChange, isPending: cancelling } = useCancelUserEmailChangeMutation();

  const expiresAt = pendingChange ? new Date(pendingChange.expiredAt).toLocaleString('fr-FR') : undefined;
  const proof = proofOf(user);

  const refreshPendingChange = () =>
    queryClient.invalidateQueries({ queryKey: [useUserPendingEmailChangeQuery.rootKey] });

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

  const renderForm = () =>
    proof ? (
      <EmailChangeForm proof={proof} onSettled={() => void refreshPendingChange()} />
    ) : (
      <p className="text-muted-foreground text-sm leading-relaxed">
        Il faut un mot de passe pour changer d'adresse, et votre compte n'en a pas encore. Déconnectez-vous,
        choisissez-en un avec « Mot de passe oublié ? », puis revenez ici.
      </p>
    );

  return (
    <Loader loading={loadingPendingChange || !user}>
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
        renderForm()
      )}
    </Loader>
  );
};
