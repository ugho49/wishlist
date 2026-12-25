import { useCurrentUser } from '../../hooks/useCurrentUser';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { ProfilePictureButton } from './ProfilePictureButton';

type ProfilePicturePromptModalProps = {
  open: boolean;
  onClose: () => void;
};

export const ProfilePicturePromptModal = ({ open, onClose }: ProfilePicturePromptModalProps) => {
  const hasPicture = Boolean(useCurrentUser()?.pictureUrl);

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
        <Button variant={hasPicture ? 'primary' : 'outline'} onClick={onClose} className="w-full sm:w-auto">
          {hasPicture ? 'Continuer' : 'Plus tard'}
        </Button>
      }
    >
      <ProfilePictureButton size="120px" />
    </Dialog>
  );
};
