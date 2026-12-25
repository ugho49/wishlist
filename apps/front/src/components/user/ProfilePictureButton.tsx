import type { AvatarUpdateButtonProps } from './AvatarUpdateButton';

import { match } from 'ts-pattern';

import { uploadUserPicture } from '../../api/upload';
import {
  type ExplainableRejection,
  rejectionMessage,
  rejectionPattern,
  useRemoveCurrentUserPictureMutation,
  useUpdateUserPictureFromAccountMutation,
} from '../../gql';
import { useCurrentUser, usePatchCurrentUser } from '../../hooks/useCurrentUser';
import { UserFacingError } from '../../utils/user-facing-error';
import { AvatarUpdateButton } from './AvatarUpdateButton';

const refuse = (rejection: ExplainableRejection) => {
  throw new UserFacingError(rejectionMessage(rejection));
};

/** The photo of the current user, changed from a file, their Google account, or removed. */
export const ProfilePictureButton = (props: Pick<AvatarUpdateButtonProps, 'size' | 'compact'>) => {
  const user = useCurrentUser();
  const patchCurrentUser = usePatchCurrentUser();
  const { mutateAsync: updatePictureFromAccount } = useUpdateUserPictureFromAccountMutation();
  const { mutateAsync: removePicture } = useRemoveCurrentUserPictureMutation();

  return (
    <AvatarUpdateButton
      {...props}
      pictureUrl={user?.pictureUrl ?? undefined}
      accounts={user?.accounts ?? []}
      onPictureUpdated={pictureUrl => patchCurrentUser({ pictureUrl })}
      uploadPictureHandler={uploadUserPicture}
      updatePictureFromAccountHandler={async accountId => {
        const res = await updatePictureFromAccount({ input: { accountId } });
        match(res.updateUserPictureFromAccount)
          .with({ __typename: 'VoidOutput' }, () => undefined)
          .with(rejectionPattern, refuse)
          .exhaustive();
      }}
      deletePictureHandler={async () => {
        const res = await removePicture({});
        match(res.removeUserPicture)
          .with({ __typename: 'VoidOutput' }, () => undefined)
          .with(rejectionPattern, refuse)
          .exhaustive();
      }}
    />
  );
};
