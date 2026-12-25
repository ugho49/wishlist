import type { Area } from 'react-easy-crop';

import { useCallback, useState } from 'react';
import Cropper from 'react-easy-crop';

import { useToast } from '../../hooks/useToast';
import { getCroppedImg } from '../../utils/canvas.utils';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Slider } from '../ui/slider';

export type AvatarCropperModalProps = {
  imageSrc: string;
  handleSave: (file: File) => void | Promise<void>;
  handleClose: () => void;
};

export const AvatarCropperModal = ({ handleClose, imageSrc, handleSave }: AvatarCropperModalProps) => {
  const { addToast } = useToast();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState<number>(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area>({ width: 0, height: 0, x: 0, y: 0 });
  const [loading, setLoading] = useState(false);

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const getCroppedImage = useCallback(async () => {
    setLoading(true);
    try {
      const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels, rotation);
      await handleSave(croppedImage);
    } catch {
      addToast({ message: "Une erreur s'est produite lors du redimensionnement de l'image", variant: 'error' });
      handleClose();
    } finally {
      setLoading(false);
    }
  }, [imageSrc, croppedAreaPixels, rotation, handleSave, addToast, handleClose]);

  return (
    <Dialog
      open
      onClose={handleClose}
      title="Recadrer la photo"
      mobile="fullscreen"
      bodyClassName="flex flex-col gap-3"
      footer={
        <>
          <Button variant="ghost" onClick={() => handleClose()} disabled={loading}>
            Annuler
          </Button>
          <Button onClick={() => getCroppedImage()} loading={loading}>
            Sauvegarder
          </Button>
        </>
      }
    >
      <div className="relative min-h-72 w-full flex-1 overflow-hidden rounded-2xl bg-[#0b1824] sm:min-h-96">
        <Cropper
          image={imageSrc}
          crop={crop}
          rotation={rotation}
          zoom={zoom}
          aspect={1}
          objectFit="contain"
          onCropChange={setCrop}
          onRotationChange={setRotation}
          onCropComplete={onCropComplete}
          onZoomChange={setZoom}
        />
      </div>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 text-muted-foreground text-sm">
        <span>Zoom</span>
        <Slider
          aria-label="Zoom"
          value={[zoom]}
          min={1}
          max={3}
          step={0.1}
          onValueChange={([next = zoom]) => setZoom(next)}
        />
        <span>Rotation</span>
        <Slider
          aria-label="Rotation"
          value={[rotation]}
          min={0}
          max={360}
          step={1}
          onValueChange={([next = rotation]) => setRotation(next)}
        />
      </div>
    </Dialog>
  );
};
