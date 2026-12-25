import type { RootState } from '../../core/store';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { match } from 'ts-pattern';

import { uploadUserPicture } from '../../api/upload';
import { OnboardingService } from '../../core/services/onboarding.service';
import { updatePicture } from '../../core/store/features/userProfileSlice';
import {
  rejectionMessage,
  rejectionPattern,
  useRemoveCurrentUserPictureMutation,
  useUpdateUserPictureFromAccountMutation,
  useUserProfileCurrentUserQuery,
} from '../../gql';
import { useToast } from '../../hooks/useToast';
import { AvatarUpdateButton } from '../user/AvatarUpdateButton';

const mapState = (state: RootState) => ({
  pictureUrl: state.userProfile.pictureUrl,
  userId: state.auth.user?.id,
});

export const WelcomeAvatar = () => {
  const { pictureUrl, userId } = useSelector(mapState);
  const { addToast } = useToast();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { data } = useUserProfileCurrentUserQuery(undefined, { select: d => d.currentUser });
  const user = data?.__typename === 'CurrentUser' ? data : undefined;
  const { mutateAsync: updatePictureFromAccount } = useUpdateUserPictureFromAccountMutation();
  const { mutateAsync: removePicture } = useRemoveCurrentUserPictureMutation();

  // Asked here: the prompt of the app would ask again
  useEffect(() => {
    if (userId) new OnboardingService(userId).markSetProfilePictureAsShown();
  }, [userId]);

  // AvatarUpdateButton applies the change unless the handler throws
  const fail = (rejection: Parameters<typeof rejectionMessage>[0]) => {
    addToast({ message: rejectionMessage(rejection), variant: 'error' });
    throw new Error(rejectionMessage(rejection));
  };

  return (
    <AvatarUpdateButton
      compact
      size="72px"
      pictureUrl={pictureUrl || user?.pictureUrl || undefined}
      accounts={user?.accounts ?? []}
      onPictureUpdated={newPictureUrl => {
        dispatch(updatePicture(newPictureUrl));
        void queryClient.invalidateQueries({ queryKey: ['UserProfileCurrentUser'] });
      }}
      uploadPictureHandler={file => uploadUserPicture(file)}
      updatePictureFromAccountHandler={async accountId => {
        const res = await updatePictureFromAccount({ input: { accountId } });
        match(res.updateUserPictureFromAccount)
          .with({ __typename: 'VoidOutput' }, () => undefined)
          .with(rejectionPattern, fail)
          .exhaustive();
      }}
      deletePictureHandler={async () => {
        const res = await removePicture({});
        match(res.removeUserPicture)
          .with({ __typename: 'VoidOutput' }, () => undefined)
          .with(rejectionPattern, fail)
          .exhaustive();
      }}
    />
  );
};
