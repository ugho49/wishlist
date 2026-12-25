import type { WishlistId } from '@wishlist/common';
import type * as Types from '../../gql/__generated__/types';
import type { WishlistItem } from '../wishlist/wishlist.types';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { INPUT_LIMITS } from '@wishlist/common';
import { useSettle } from '@wishlist/front-hooks';
import { Camera, Save, ScanSearch } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { TidyURL } from 'tidy-url';
import { z } from 'zod';

import { useCreateItemMutation, useScanItemUrlMutation, useUpdateItemMutation, useWishlistPageQuery } from '../../gql';
import { getClothingDetailsPlaceholder, getClothingKind, shouldShowClothingSizeHint } from '../../utils/clothing.utils';
import { isValidUrl } from '../../utils/router.utils';
import { zodRequiredString, zodText } from '../../utils/validation';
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

const isEmptyOrUrl = (value: string) => value === '' || isValidUrl(value);

const schema = z.object({
  name: zodRequiredString(INPUT_LIMITS.itemName),
  description: zodText(INPUT_LIMITS.itemDescription),
  url: zodText(INPUT_LIMITS.url).refine(isEmptyOrUrl, "L'url saisie n'est pas valide"),
  pictureUrl: zodText(INPUT_LIMITS.url).refine(isEmptyOrUrl, "L'url saisie n'est pas valide"),
  score: z.number().nullable(),
});

type FormFields = z.infer<typeof schema>;

const toForm = (item: WishlistItem | undefined): FormFields => ({
  name: item?.name ?? '',
  description: item?.description ?? '',
  url: item?.url ?? '',
  pictureUrl: item?.pictureUrl ?? '',
  score: item?.score || null,
});

export const ItemFormDialog = ({ title, open, item, mode, handleClose, wishlistId }: ItemFormDialogProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const formId = useId();
  /** The shop no longer serves it, or it is not a picture. */
  const [failedPictureUrl, setFailedPictureUrl] = useState<string>();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    values: toForm(item),
    // The list refreshes on its own: never over what is being typed
    resetOptions: { keepDirtyValues: true },
  });
  const [name, description, url, pictureUrl] = useWatch({
    control,
    name: ['name', 'description', 'url', 'pictureUrl'],
  });

  const pictureFailed = pictureUrl !== '' && pictureUrl === failedPictureUrl;
  const clothingKind = getClothingKind(name);
  const showClothingSizeHint = shouldShowClothingSizeHint(name, description);

  const { mutateAsync: createItem } = useCreateItemMutation();
  const { mutateAsync: updateItem } = useUpdateItemMutation();
  const { mutateAsync: scanItemUrl, isPending: scanning } = useScanItemUrlMutation();

  const onSaved = () => {
    void queryClient.invalidateQueries({ queryKey: useWishlistPageQuery.getKey({ wishlistId }) });
    reset();
    handleClose();
  };

  // A new wish closed by mistake is still there when the dialog opens again, a change given up is not
  const onClose = () => {
    if (mode === 'edit') reset();
    handleClose();
  };

  const onSubmit = async (form: FormFields) => {
    const input: Types.UpdateItemInput = {
      name: form.name,
      description: form.description || undefined,
      url: form.url ? TidyURL.clean(form.url).url : undefined,
      pictureUrl: form.pictureUrl || undefined,
      score: form.score ?? undefined,
    };

    if (mode === 'create') {
      const created = await settle(createItem({ input: { wishlistId, ...input } }), {
        success: 'Souhait créé avec succès',
      });
      if (created) onSaved();
    }

    if (mode === 'edit') {
      const updated = await settle(updateItem({ itemId: item.id, input }), {
        success: 'Le souhait a bien été modifié',
      });
      if (updated) onSaved();
    }
  };

  /** Looks for a picture on the page of the shop. */
  const scanUrl = async (urlToScan: string) => {
    if (scanning || !urlToScan || !isValidUrl(urlToScan)) return;

    const scanned = await settle(scanItemUrl({ input: { url: urlToScan } }));
    if (scanned?.pictureUrl) setValue('pictureUrl', scanned.pictureUrl, { shouldDirty: true, shouldValidate: true });
  };

  const pictureHelperText = () => {
    if (errors.pictureUrl) return errors.pictureUrl.message;
    if (pictureFailed) return "Cette photo ne s'affiche pas : le souhait aura un cadeau à la place.";
    return pictureUrl ? <CharsRemaining max={INPUT_LIMITS.url} value={pictureUrl} /> : undefined;
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      mobile="fullscreen"
      title={title}
      description="Renseigner les informations sur le souhait"
      footer={
        <Button type="submit" form={formId} size="lg" fullWidth loading={isSubmitting} disabled={scanning}>
          <Save />
          {mode === 'create' ? 'Ajouter' : 'Modifier'}
        </Button>
      }
    >
      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <TextField
          {...register('name')}
          label="Titre du souhait"
          required
          autoComplete="off"
          maxLength={INPUT_LIMITS.itemName}
          placeholder="Titre du souhait"
          error={!!errors.name}
          helperText={
            errors.name?.message ?? (name ? <CharsRemaining max={INPUT_LIMITS.itemName} value={name} /> : undefined)
          }
        />

        <ClothingSizeHint title={name} description={description} />

        <TextField
          {...register('description')}
          label="Détails"
          autoComplete="off"
          inputClassName={showClothingSizeHint ? 'border-warning' : undefined}
          maxLength={INPUT_LIMITS.itemDescription}
          placeholder={getClothingDetailsPlaceholder(clothingKind)}
          error={!!errors.description}
          helperText={
            errors.description?.message ??
            (description ? <CharsRemaining max={INPUT_LIMITS.itemDescription} value={description} /> : undefined)
          }
        />

        <div>
          <TextField
            {...register('url', {
              onChange: event => {
                // The first link pasted brings its picture by itself
                if (url === '' && getValues('pictureUrl') === '') void scanUrl(event.target.value.trim());
              },
            })}
            label="URL"
            type="url"
            autoComplete="off"
            // Not disabled: the field would lose the focus
            readOnly={scanning}
            maxLength={INPUT_LIMITS.url}
            placeholder="Ex: https://www.google.com"
            error={!!errors.url}
            helperText={errors.url?.message}
          />
          {url && isValidUrl(url) ? (
            <Button variant="ghost" className="-ml-2 h-10 px-2" loading={scanning} onClick={() => void scanUrl(url)}>
              <ScanSearch />
              Scanner l'url
            </Button>
          ) : null}
        </div>

        <div className="flex items-start gap-3">
          <TextField
            {...register('pictureUrl')}
            label="URL de photo"
            type="url"
            autoComplete="off"
            readOnly={scanning}
            maxLength={INPUT_LIMITS.url}
            placeholder="Ex: https://www.google.com"
            error={!!errors.pictureUrl}
            helperText={pictureHelperText()}
          />

          {pictureUrl && isValidUrl(pictureUrl) ? (
            <Avatar
              key={pictureUrl}
              src={pictureUrl}
              square
              // Lines up with the field, under its label
              className="mt-6.5 size-11"
              onLoadingStatusChange={status => {
                if (status === 'error') setFailedPictureUrl(pictureUrl);
              }}
            >
              <Camera aria-hidden />
            </Avatar>
          ) : null}
        </div>

        <div>
          <InputLabel>Niveau de préférence</InputLabel>
          <Controller
            control={control}
            name="score"
            render={({ field }) => <Rating value={field.value} onChange={field.onChange} size="large" />}
          />
        </div>
      </form>
    </Dialog>
  );
};
