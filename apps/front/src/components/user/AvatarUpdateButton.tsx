import type { UpdateUserPictureHttpResponse, UserAccountId } from '@wishlist/common';
import type React from 'react';

import { Camera, CloudUpload, ImageOff, Pencil } from 'lucide-react';
import { useRef, useState } from 'react';

import { type UserAccount, UserAccountProvider } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/cn';
import { ACCEPT_IMG, sanitizeImgToUrl } from '../../utils/images.utils';
import { errorMessage } from '../../utils/user-facing-error';
import { AvatarCropperModal } from '../common/AvatarCropperModal';
import { CustomIcon } from '../common/CustomIcon';
import { Avatar } from '../ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Spinner } from '../ui/feedback';

export type AvatarUpdateButtonProps = {
  // The three handlers throw when nothing changed, a `UserFacingError` to say why
  uploadPictureHandler: (file: File) => Promise<UpdateUserPictureHttpResponse>;
  updatePictureFromAccountHandler: (accountId: UserAccountId) => Promise<void>;
  deletePictureHandler: () => Promise<void>;
  onPictureUpdated: (pictureUrl: string | undefined) => void;
  pictureUrl?: string;
  accounts: UserAccount[];
  size?: string;
  compact?: boolean;
};

export const AvatarUpdateButton = ({
  pictureUrl,
  accounts,
  uploadPictureHandler,
  updatePictureFromAccountHandler,
  deletePictureHandler,
  onPictureUpdated,
  size = '60px',
  compact = false,
}: AvatarUpdateButtonProps) => {
  const [loading, setLoading] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | undefined>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const { addToast } = useToast();
  const inputFileRef = useRef<HTMLInputElement | null>(null);
  const googleAccount = accounts.find(account => account.provider === UserAccountProvider.Google);

  const removePicture = async () => {
    setLoading(true);
    try {
      await deletePictureHandler();
      onPictureUpdated(undefined);
    } catch (error) {
      addToast({ message: errorMessage(error), variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const selectAPicture = () => inputFileRef.current?.click();

  const onFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const file = e.target.files[0];
    if (!file) return;

    const imageDataUrl = await sanitizeImgToUrl(file);

    setImageSrc(imageDataUrl);

    e.target.value = '';
  };

  const uploadProfilePicture = async (file: File) => {
    setLoading(true);

    try {
      const res = await uploadPictureHandler(file);
      onPictureUpdated(res.picture_url);
    } catch (error) {
      addToast({ message: errorMessage(error), variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const updateWithAccountPicture = async (account?: UserAccount) => {
    if (!account) return;

    setLoading(true);

    try {
      await updatePictureFromAccountHandler(account.id);
      onPictureUpdated(account.pictureUrl!);
    } catch (error) {
      addToast({ message: errorMessage(error), variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {imageSrc && (
        <AvatarCropperModal
          imageSrc={imageSrc}
          handleClose={() => setImageSrc(undefined)}
          handleSave={async file => {
            setImageSrc(undefined);
            await uploadProfilePicture(file);
          }}
        />
      )}

      <div className={cn('flex flex-col items-center gap-3', compact && 'block shrink-0')}>
        <div className="relative w-fit">
          <button
            type="button"
            aria-label={pictureUrl ? 'Modifier la photo de profil' : 'Ajouter une photo de profil'}
            onClick={() => (pictureUrl ? setMenuOpen(true) : selectAPicture())}
            className="block rounded-full transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Avatar
              src={loading ? undefined : pictureUrl}
              className={cn(
                'bg-primary text-primary-foreground',
                pictureUrl && 'border-4 border-primary/70',
                pictureUrl && compact && 'border-2',
              )}
              style={{ width: size, height: size }}
            >
              {loading ? <Spinner className="size-1/3! text-current" /> : <Camera aria-hidden className="size-1/3!" />}
            </Avatar>
          </button>

          {pictureUrl ? (
            <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
              <DropdownMenuTrigger
                aria-label="Options de la photo de profil"
                className={cn(
                  'absolute -right-1 -bottom-1 flex size-10 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-soft transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  compact && 'size-7',
                )}
              >
                <Pencil aria-hidden className={compact ? 'size-3.5' : 'size-4.5'} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center">
                <DropdownMenuItem onSelect={selectAPicture}>
                  <CloudUpload />
                  Mettre à jour la photo de profil
                </DropdownMenuItem>
                {googleAccount ? (
                  <DropdownMenuItem onSelect={() => void updateWithAccountPicture(googleAccount)}>
                    <CustomIcon name="google" style={{ width: 18, height: 18 }} />
                    Utiliser ma photo google
                    <Avatar src={googleAccount.pictureUrl} className="ml-auto size-6" />
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem destructive onSelect={() => void removePicture()}>
                  <ImageOff />
                  Supprimer la photo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>

        {!pictureUrl && !compact ? (
          <p className="text-center text-muted-foreground text-sm">
            Cliquez sur l'icône ci-dessus pour ajouter une photo
          </p>
        ) : null}
      </div>

      <input ref={inputFileRef} type="file" hidden accept={ACCEPT_IMG} onChange={onFileInputChange} />
    </>
  );
};
