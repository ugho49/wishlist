import type { WishlistId } from '@wishlist/common';
import type { FormEvent } from 'react';
import type * as Types from '../../gql/__generated__/types';
import type { WishlistItem } from '../wishlist/wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@wishlist/front-hooks';
import { Camera, Save, ScanSearch } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { TidyURL } from 'tidy-url';
import { match } from 'ts-pattern';

import {
  rejectionMessage,
  rejectionPattern,
  useCreateItemMutation,
  useScanItemUrlMutation,
  useUpdateItemMutation,
} from '../../gql';
import { getClothingDetailsPlaceholder, getClothingKind, shouldShowClothingSizeHint } from '../../utils/clothing.utils';
import { isValidUrl } from '../../utils/router.utils';
import { CharsRemaining } from '../common/CharsRemaining';
import { InputLabel } from '../common/InputLabel';
import { Rating } from '../common/Rating';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { TextField } from '../ui/field';
import { ClothingSizeHint } from './ClothingSizeHint';

type ModeProps<T> = T extends 'create'
  ? { mode: 'create'; item?: never }
  : T extends 'edit'
    ? { mode: 'edit'; item: WishlistItem }
    : never;

export type ItemFormDialogProps = (ModeProps<'create'> | ModeProps<'edit'>) & {
  open: boolean;
  wishlistId: WishlistId;
  title: string;
  handleClose: () => void;
};

const getPictureHelperText = (pictureUrl: string, valid: boolean | undefined) => {
  if (valid === false) return "L'url saisie ne contient pas une image";
  return valid && pictureUrl ? <CharsRemaining max={1000} value={pictureUrl} /> : undefined;
};

export const ItemFormDialog = ({ title, open, item, mode, handleClose, wishlistId }: ItemFormDialogProps) => {
  const { addToast } = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [pictureUrl, setPictureUrl] = useState('');
  const [validPictureUrl, setValidPictureUrl] = useState<boolean | undefined>(true);
  const [score, setScore] = useState<number | null>(null);
  const [scanUrlLoading, setScanUrlLoading] = useState(false);
  const queryClient = useQueryClient();

  const formId = useId();

  const invalidUrl = url !== '' && !isValidUrl(url);
  const formIsValid =
    name.trim() !== '' && !invalidUrl && ((pictureUrl && validPictureUrl === true) || !pictureUrl) && !scanUrlLoading;
  const clothingKind = getClothingKind(name);
  const showClothingSizeHint = shouldShowClothingSizeHint(name, description);

  const resetForm = () => {
    setName('');
    setDescription('');
    setUrl('');
    setPictureUrl('');
    setScore(null);
  };

  const invalidateWishlist = () => queryClient.invalidateQueries({ queryKey: ['WishlistPage', { wishlistId }] });

  const { mutateAsync: createItem, isPending: createItemPending } = useCreateItemMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const { mutateAsync: updateItem, isPending: updateItemPending } = useUpdateItemMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const loading = useMemo(() => createItemPending || updateItemPending, [createItemPending, updateItemPending]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const base: Types.UpdateItemInput = {
      name,
      description: description === '' ? undefined : description,
      url: url === '' ? undefined : TidyURL.clean(url).url,
      pictureUrl: pictureUrl === '' ? undefined : pictureUrl,
      score: score === null ? undefined : score,
    };

    if (mode === 'create') {
      const res = await createItem({ input: { wishlistId, ...base } });
      match(res.createItem)
        .with({ __typename: 'Item' }, () => {
          addToast({ message: 'Souhait créé avec succès', variant: 'success' });
          void invalidateWishlist();
          resetForm();
          handleClose();
        })
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    }

    if (mode === 'edit') {
      const res = await updateItem({ itemId: item.id, input: base });
      match(res.updateItem)
        .with({ __typename: 'VoidOutput' }, () => {
          addToast({ message: 'Le souhait à bien été modifié', variant: 'success' });
          void invalidateWishlist();
          handleClose();
        })
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    }
  };

  useEffect(() => {
    if (!item) return;

    setName(item.name);
    setDescription(item.description || '');
    setUrl(item.url || '');
    setPictureUrl(item.pictureUrl || '');
    setScore(item.score || null);
  }, [item]);

  const { mutateAsync: scanItemUrl } = useScanItemUrlMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
    onSettled: () => setScanUrlLoading(false),
  });

  const scanUrl = useCallback(
    async (urlToScan: string) => {
      if (scanUrlLoading) return;
      if (!urlToScan) return;
      if (!isValidUrl(urlToScan)) return;

      setScanUrlLoading(true);

      const res = await scanItemUrl({ input: { url: urlToScan } });
      match(res.scanItemUrl)
        .with({ __typename: 'ScanItemUrlOutput' }, output => setPictureUrl(output.pictureUrl || ''))
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    },
    [scanUrlLoading, scanItemUrl, addToast],
  );

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      mobile="fullscreen"
      title={title}
      description="Renseigner les informations sur le souhait"
      footer={
        <Button type="submit" form={formId} size="lg" fullWidth loading={loading} disabled={!formIsValid}>
          <Save />
          {mode === 'create' ? 'Ajouter' : 'Modifier'}
        </Button>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Titre du souhait"
          required
          autoComplete="off"
          disabled={loading}
          value={name}
          maxLength={40}
          placeholder="Titre du souhait"
          helperText={name ? <CharsRemaining max={40} value={name} /> : undefined}
          onChange={e => setName(e.target.value)}
        />

        <ClothingSizeHint title={name} description={description} />

        <TextField
          label="Détails"
          autoComplete="off"
          disabled={loading}
          value={description}
          inputClassName={showClothingSizeHint ? 'border-warning' : undefined}
          maxLength={120}
          placeholder={getClothingDetailsPlaceholder(clothingKind)}
          helperText={description ? <CharsRemaining max={120} value={description} /> : undefined}
          onChange={e => setDescription(e.target.value)}
        />

        <div>
          <TextField
            label="URL"
            type="url"
            autoComplete="off"
            disabled={loading || scanUrlLoading}
            value={url}
            maxLength={1000}
            placeholder="Ex: https://www.google.com"
            error={invalidUrl}
            helperText={invalidUrl ? "L'url saisie n'est pas valide" : undefined}
            onChange={e => {
              const newVal = e.target.value;
              if (pictureUrl === '' && url === '') {
                // biome-ignore lint/nursery/noFloatingPromises: it's okay to not await here
                scanUrl(newVal);
              }
              setUrl(newVal);
            }}
          />
          {!invalidUrl && url && (
            <Button
              variant="ghost"
              className="-ml-2 h-10 px-2"
              disabled={loading}
              loading={scanUrlLoading}
              onClick={() => void scanUrl(url)}
            >
              <ScanSearch />
              Scanner l'url
            </Button>
          )}
        </div>

        <div className="flex items-start gap-3">
          <TextField
            label="URL de photo"
            type="url"
            autoComplete="off"
            disabled={loading || scanUrlLoading}
            value={pictureUrl}
            maxLength={1000}
            placeholder="Ex: https://www.google.com"
            error={validPictureUrl === false}
            helperText={getPictureHelperText(pictureUrl, validPictureUrl)}
            onChange={e => {
              setValidPictureUrl(undefined);
              setPictureUrl(e.target.value);
            }}
          />

          {pictureUrl && validPictureUrl !== false && (
            <Avatar
              src={pictureUrl}
              square
              // Lines up with the field, under its label
              className="mt-6.5 size-11"
              onLoadingStatusChange={status => {
                if (status === 'loaded') setValidPictureUrl(true);
                if (status === 'error') setValidPictureUrl(false);
              }}
            >
              <Camera aria-hidden />
            </Avatar>
          )}
        </div>

        <div>
          <InputLabel>Niveau de préférence</InputLabel>
          <Rating value={score} disabled={loading} onChange={setScore} size="large" />
        </div>
      </form>
    </Dialog>
  );
};
