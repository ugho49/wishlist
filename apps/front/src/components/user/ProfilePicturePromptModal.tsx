import type { RootState } from '../../core/store';

import { useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { match } from 'ts-pattern';

import { uploadUserPicture } from '../../api/upload';
import { updatePicture } from '../../core/store/features/userProfileSlice';
import {
  rejectionMessage,
  rejectionPattern,
  useRemoveCurrentUserPictureMutation,
  useUpdateUserPictureFromAccountMutation,
  useUserProfileCurrentUserQuery,
} from '../../gql';
import { useToast } from '../../hooks/useToast';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { AvatarUpdateButton } from './AvatarUpdateButton';

type ProfilePicturePromptModalProps = {
  open: boolean;
  onClose: () => void;
};

const mapState = (state: RootState) => state.userProfile.pictureUrl;

export const ProfilePicturePromptModal = ({ open, onClose }: ProfilePicturePromptModalProps) => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const { data } = useUserProfileCurrentUserQuery(undefined, {
    select: d => d.currentUser,
  });
  const user = data?.__typename === 'CurrentUser' ? data : undefined;
  const pictureUrl = useSelector(mapState);

  const { mutateAsync: updatePictureFromAccount } = useUpdateUserPictureFromAccountMutation();
  const { mutateAsync: removePicture } = useRemoveCurrentUserPictureMutation();

  const handlePictureUpdated = (newPictureUrl: string | undefined) => {
    dispatch(updatePicture(newPictureUrl));
    void queryClient.invalidateQueries({ queryKey: ['UserProfileCurrentUser'] });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      locked
      size="sm"
      title="Personnalisez votre profil ! 📸"
      description="Ajoutez votre photo de profil pour que vos amis vous reconnaissent facilement lors des échanges de cadeaux et des événements."
      bodyClassName="py-6"
      footer={
        <Button variant={pictureUrl ? 'primary' : 'outline'} onClick={onClose} className="w-full sm:w-auto">
          {pictureUrl ? 'Continuer' : 'Plus tard'}
        </Button>
      }
    >
      <AvatarUpdateButton
        pictureUrl={pictureUrl}
        accounts={user?.accounts || []}
        onPictureUpdated={handlePictureUpdated}
        uploadPictureHandler={file => uploadUserPicture(file)}
        updatePictureFromAccountHandler={async accountId => {
          const res = await updatePictureFromAccount({ input: { accountId } });
          match(res.updateUserPictureFromAccount)
            .with({ __typename: 'VoidOutput' }, () => undefined)
            .with(rejectionPattern, rejection => {
              addToast({ message: rejectionMessage(rejection), variant: 'error' });
              // AvatarUpdateButton applies the new picture unless the handler throws
              throw new Error(rejectionMessage(rejection));
            })
            .exhaustive();
        }}
        deletePictureHandler={async () => {
          const res = await removePicture({});
          match(res.removeUserPicture)
            .with({ __typename: 'VoidOutput' }, () => undefined)
            .with(rejectionPattern, rejection => {
              addToast({ message: rejectionMessage(rejection), variant: 'error' });
              // AvatarUpdateButton removes the picture unless the handler throws
              throw new Error(rejectionMessage(rejection));
            })
            .exhaustive();
        }}
        size="120px"
      />
    </Dialog>
  );
};
