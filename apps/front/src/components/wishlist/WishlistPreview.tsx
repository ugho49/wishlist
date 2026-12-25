import type React from 'react';

import { Camera } from 'lucide-react';
import { useRef, useState } from 'react';

import { WishlistMode } from '../../gql';
import { ACCEPT_IMG, sanitizeImgToUrl } from '../../utils/images.utils';
import { getAvatarUrl } from '../../utils/wishlist.utils';
import { AvatarCropperModal } from '../common/AvatarCropperModal';
import { InputLabel } from '../common/InputLabel';
import { Button } from '../ui/button';
import { WishlistAvatar } from './WishlistAvatar';

const logoCaption = (params: { hasLogo: boolean; mode: WishlistMode }): string => {
  if (params.hasLogo) return 'Image personnalisée';
  // Same fallback as getAvatarUrl: only the lists in surprise mode show the owner's picture
  if (params.mode === WishlistMode.Surprise) return 'Par défaut, votre photo de profil';
  return 'Ajoutez une photo de la personne';
};

export type WishlistPreviewProps = {
  title: string;
  /** Custom logo of the list, if any. */
  logoUrl?: string;
  mode: WishlistMode;
  ownerPictureUrl?: string | null;
  loading: boolean;
  onLogoChange: (file: File) => void | Promise<void>;
  onLogoRemove: () => void | Promise<void>;
};

/**
 * The list as it will show up for the others (title and logo), with the logo picker.
 * Without a custom logo, it shows the same fallback as the list cards and header.
 */
export const WishlistPreview = (props: WishlistPreviewProps) => {
  const { title, logoUrl, mode, ownerPictureUrl, loading, onLogoChange, onLogoRemove } = props;
  const [tmpLogoSrc, setTmpLogoSrc] = useState<string | undefined>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const avatarUrl = getAvatarUrl({ wishlist: { logoUrl, mode }, ownerPictureUrl });
  const openFilePicker = () => fileInputRef.current?.click();

  const onLogoInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setTmpLogoSrc(await sanitizeImgToUrl(file));
    e.target.value = '';
  };

  return (
    <div>
      {!!tmpLogoSrc && (
        <AvatarCropperModal
          imageSrc={tmpLogoSrc}
          handleClose={() => setTmpLogoSrc(undefined)}
          handleSave={async file => {
            setTmpLogoSrc(undefined);
            await onLogoChange(file);
          }}
        />
      )}
      <input ref={fileInputRef} type="file" hidden accept={ACCEPT_IMG} onChange={onLogoInputChange} />

      <InputLabel>Aperçu de la liste</InputLabel>
      <div className="flex items-center gap-4 rounded-2xl bg-muted p-4">
        <button
          type="button"
          onClick={openFilePicker}
          disabled={loading}
          aria-label="Changer l'image de la liste"
          className="group relative shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:opacity-60"
        >
          <WishlistAvatar src={avatarUrl} className="size-18" />
          <span className="absolute -right-0.5 -bottom-0.5 flex size-7 items-center justify-center rounded-full border bg-card text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Camera aria-hidden className="size-4" />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <p className="wrap-anywhere font-heading font-semibold text-lg leading-snug">{title}</p>
          <p className="mt-0.5 text-muted-foreground text-xs">{logoCaption({ hasLogo: !!logoUrl, mode })}</p>
          <div className="mt-1 -ml-3 flex flex-wrap">
            <Button variant="ghost" size="sm" className="h-10" onClick={openFilePicker} disabled={loading}>
              Changer l'image
            </Button>
            {!!logoUrl && (
              <Button
                variant="destructive-ghost"
                size="sm"
                className="h-10"
                onClick={() => onLogoRemove()}
                disabled={loading}
              >
                Retirer
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
