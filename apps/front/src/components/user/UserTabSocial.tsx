import type { UserAccountId } from '@wishlist/common';
import type { RootState } from '../../core/store';

import { useGoogleLogin } from '@react-oauth/google';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@wishlist/front-hooks';
import { Unlink } from 'lucide-react';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { match } from 'ts-pattern';

import { addUserAccount, removeUserAccount } from '../../core/store/features/userProfileSlice';
import {
  rejectionMessage,
  rejectionPattern,
  UserAccountProvider,
  useLinkCurrentUserWithGoogleMutation,
  useUnlinkCurrentUserAccountMutation,
} from '../../gql';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { CustomIcon } from '../common/CustomIcon';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { IconBadge } from './IconBadge';

const mapState = (state: RootState) => state.userProfile;

export const UserTabSocial = () => {
  const userState = useSelector(mapState);
  const [loadingSocial, setLoadingSocial] = useState(false);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const googleAccount = (userState.accounts || []).find(account => account.provider === UserAccountProvider.Google);

  const invalidateCurrentUser = () => queryClient.invalidateQueries({ queryKey: ['UserProfileCurrentUser'] });

  const linkGoogle = useGoogleLogin({
    onSuccess: response => linkSocial(response.code),
    onError: () => {
      setLoadingSocial(false);
      addToast({ message: "Une erreur s'est produite", variant: 'error' });
    },
    flow: 'auth-code',
  });

  const { mutateAsync: unlinkAccountMutation } = useUnlinkCurrentUserAccountMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
    onSettled: () => setLoadingSocial(false),
  });

  const { mutateAsync: linkSocialMutation } = useLinkCurrentUserWithGoogleMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
    onSettled: () => setLoadingSocial(false),
  });

  const unlinkAccount = async (accountId: UserAccountId) => {
    const res = await unlinkAccountMutation({ accountId });
    match(res.unlinkCurrentUserAccount)
      .with({ __typename: 'VoidOutput' }, () => {
        dispatch(removeUserAccount(accountId));
        void invalidateCurrentUser();
        addToast({ message: 'Compte google dissocié avec succès', variant: 'success' });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const linkSocial = async (code: string) => {
    const res = await linkSocialMutation({ input: { code } });
    match(res.linkCurrentUserWithGoogle)
      .with({ __typename: 'UserAccount' }, account => {
        dispatch(addUserAccount(account));
        void invalidateCurrentUser();
        addToast({ message: 'Compte Google lié avec succès', variant: 'success' });
      })
      // Google refused the code: the session of the user is fine
      .with({ __typename: 'UnauthorizedRejection' }, () =>
        addToast({ message: 'La connexion à Google a échoué, réessayez', variant: 'error' }),
      )
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <Card>
      <Loader loading={!userState.isUserLoaded}>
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

          {googleAccount ? (
            <ConfirmButton
              confirmTitle="Dissocier votre compte Google"
              confirmText="Voulez-vous vraiment dissocier votre compte Google ?"
              loading={loadingSocial}
              disabled={loadingSocial}
              destructive
              variant="destructive-ghost"
              onClick={() => void unlinkAccount(googleAccount.id)}
            >
              <Unlink />
              Dissocier
            </ConfirmButton>
          ) : (
            <Button
              variant="outline"
              loading={loadingSocial}
              onClick={() => {
                setLoadingSocial(true);
                linkGoogle();
              }}
            >
              Lier votre compte Google
            </Button>
          )}
        </div>
      </Loader>
    </Card>
  );
};
