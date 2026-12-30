import type { UserAccountId } from '@wishlist/common';

import { useGoogleLogin } from '@react-oauth/google';
import { useSettle, useToast } from '@wishlist/front-hooks';
import { Unlink } from 'lucide-react';
import { useState } from 'react';

import {
  UserAccountProvider,
  useLinkCurrentUserWithGoogleMutation,
  useUnlinkCurrentUserAccountMutation,
} from '../../gql';
import { useCurrentUser, usePatchCurrentUser } from '../../hooks/useCurrentUser';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { CustomIcon } from '../common/CustomIcon';
import { IconBadge } from '../common/IconBadge';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

export const UserTabSocial = () => {
  const user = useCurrentUser();
  const patchCurrentUser = usePatchCurrentUser();
  const accounts = user?.accounts ?? [];
  // From the Google window to the answer of the API
  const [linking, setLinking] = useState(false);
  const { addToast } = useToast();
  const settle = useSettle();
  const googleAccount = accounts.find(account => account.provider === UserAccountProvider.Google);

  const linkGoogle = useGoogleLogin({
    onSuccess: response => linkSocial(response.code),
    onError: () => {
      setLinking(false);
      addToast({ message: "Une erreur s'est produite", variant: 'error' });
    },
    flow: 'auth-code',
  });

  const { mutateAsync: unlinkAccountMutation, isPending: unlinking } = useUnlinkCurrentUserAccountMutation();
  const { mutateAsync: linkSocialMutation } = useLinkCurrentUserWithGoogleMutation();

  const unlinkAccount = async (accountId: UserAccountId) => {
    const unlinked = await settle(unlinkAccountMutation({ accountId }), {
      success: 'Compte Google dissocié avec succès',
    });
    if (unlinked) patchCurrentUser({ accounts: accounts.filter(account => account.id !== accountId) });
  };

  const linkSocial = async (code: string) => {
    const account = await settle(linkSocialMutation({ input: { code } }), {
      success: 'Compte Google lié avec succès',
      // Google refused the code: the session of the user is fine
      messages: { UnauthorizedRejection: 'La connexion à Google a échoué, réessayez' },
    });
    setLinking(false);
    if (account) patchCurrentUser({ accounts: [...accounts, account] });
  };

  return (
    <Card>
      <Loader loading={!user}>
        <Subtitle>Gérer les connexions sociales</Subtitle>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <IconBadge className="border bg-card">
              <CustomIcon name="google" style={{ width: 22, height: 22 }} />
            </IconBadge>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                Authentification via Google
                {googleAccount ? <Badge variant="success">Lié</Badge> : null}
              </p>
              <p className="mt-0.5 break-words text-muted-foreground text-sm">
                {googleAccount ? googleAccount.email : 'Vous pouvez vous connecter avec votre compte Google.'}
              </p>
            </div>
          </div>

          {googleAccount && user?.hasPassword ? (
            <ConfirmButton
              confirmTitle="Dissocier votre compte Google"
              confirmText="Voulez-vous vraiment dissocier votre compte Google ?"
              loading={unlinking}
              disabled={unlinking}
              destructive
              variant="destructive-ghost"
              onClick={() => void unlinkAccount(googleAccount.id)}
            >
              <Unlink />
              Dissocier
            </ConfirmButton>
          ) : null}
          {googleAccount ? null : (
            <Button
              variant="outline"
              loading={linking}
              onClick={() => {
                setLinking(true);
                linkGoogle();
              }}
            >
              Lier votre compte Google
            </Button>
          )}
        </div>

        {googleAccount && !user?.hasPassword ? (
          <p className="mt-4 text-muted-foreground text-sm leading-relaxed">
            Google est votre seul moyen de connexion. Pour le dissocier, il faut d'abord un mot de passe :
            déconnectez-vous, choisissez-en un avec « Mot de passe oublié ? », puis revenez ici.
          </p>
        ) : null}
      </Loader>
    </Card>
  );
};
