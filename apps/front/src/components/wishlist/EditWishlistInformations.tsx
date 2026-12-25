import type { DetailedWishlist } from './wishlist.types';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { INPUT_LIMITS } from '@wishlist/common';
import { Save, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { uploadWishlistLogo } from '../../api/upload';
import {
  useDeleteWishlistMutation,
  useRemoveWishlistLogoMutation,
  useStandaloneSecretSantaPageQuery,
  useUpdateWishlistMutation,
  useWishlistPageQuery,
} from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../utils/user-facing-error';
import { zodRequiredString, zodText } from '../../utils/validation';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { Subtitle } from '../common/Subtitle';
import { TextareaMarkdown } from '../common/TextareaMarkdown';
import { MY_SECRET_SANTA_WISHLIST_KEY } from '../secret-santa/standalone/useMySecretSantaWishlist';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { PublicLinkSettings } from './public/PublicLinkSettings';
import { findListSecretSanta } from './secret-santa-list';
import { WishlistModeNotice } from './WishlistModeNotice';
import { WishlistPreview } from './WishlistPreview';

export type EditWishlistInformationsProps = {
  wishlist: DetailedWishlist;
};

const schema = z.object({
  title: zodRequiredString(INPUT_LIMITS.title),
  description: zodText(INPUT_LIMITS.description).optional(),
});

type FormFields = z.infer<typeof schema>;

export const EditWishlistInformations = ({ wishlist }: EditWishlistInformationsProps) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const settle = useSettle();
  const [logoUrl, setLogoUrl] = useState<string | undefined>(wishlist.logoUrl ?? undefined);
  const navigate = useNavigate();
  const invalidateWishlist = () =>
    queryClient.invalidateQueries({ queryKey: useWishlistPageQuery.getKey({ wishlistId: wishlist.id }) });

  const {
    register,
    control,
    handleSubmit,
    formState: { isSubmitting, errors: formErrors },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    values: {
      title: wishlist.title || '',
      description: wishlist.description ?? undefined,
    },
  });

  const forSecretSanta = findListSecretSanta(wishlist.events) !== undefined;
  const watchedTitle = useWatch({ control, name: 'title' });

  const { mutateAsync: updateWishlistMutation } = useUpdateWishlistMutation();

  const { mutateAsync: uploadLogo, isPending: uploadLogoPending } = useMutation({
    mutationFn: (file: File) => uploadWishlistLogo(wishlist.id, file),
    onError: error => addToast({ message: errorMessage(error), variant: 'error' }),
    onSuccess: output => {
      setLogoUrl(output.logo_url);
      addToast({ message: 'Logo mis à jour', variant: 'info' });
      void invalidateWishlist();
    },
  });

  const { mutateAsync: removeLogoMutation, isPending: removeLogoPending } = useRemoveWishlistLogoMutation();

  const removeLogo = async () => {
    const removed = await settle(removeLogoMutation({ id: wishlist.id }), { success: 'Logo supprimé' });
    if (!removed) return;

    setLogoUrl(undefined);
    void invalidateWishlist();
  };

  const { mutateAsync: deleteWishlistMutation } = useDeleteWishlistMutation();

  const deleteWishlist = async () => {
    const deleted = await settle(deleteWishlistMutation({ id: wishlist.id }), {
      success: 'La liste à bien été supprimée',
    });
    if (!deleted) return;

    // A Secret Santa made on its own gives a new list to who deleted theirs
    queryClient.removeQueries({ queryKey: [MY_SECRET_SANTA_WISHLIST_KEY] });
    queryClient.removeQueries({ queryKey: [useStandaloneSecretSantaPageQuery.rootKey] });
    void navigate({ to: '/wishlists' });
  };

  const loadingLogoUpdate = useMemo(
    () => removeLogoPending || uploadLogoPending,
    [removeLogoPending, uploadLogoPending],
  );

  const onSubmit = async (data: FormFields) => {
    const updated = await settle(
      updateWishlistMutation({
        id: wishlist.id,
        input: { title: data.title, description: data.description || null },
      }),
      { success: 'Liste mis à jour' },
    );
    if (!updated) return;

    void invalidateWishlist();
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <Card>
        <Subtitle>Modifier les informations</Subtitle>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <WishlistPreview
            title={watchedTitle?.trim() || wishlist.title}
            logoUrl={logoUrl}
            mode={wishlist.mode}
            ownerPictureUrl={wishlist.owner.pictureUrl}
            loading={loadingLogoUpdate}
            onLogoChange={async file => {
              await uploadLogo(file);
            }}
            onLogoRemove={async () => {
              await removeLogo();
            }}
          />

          <TextField
            {...register('title')}
            label="Titre"
            autoComplete="off"
            placeholder="Ma super liste"
            error={!!formErrors.title}
            helperText={formErrors.title?.message}
          />

          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <TextareaMarkdown
                label="Description"
                autoComplete="off"
                maxLength={INPUT_LIMITS.description}
                placeholder="Une petite description (supporte le markdown) ..."
                error={!!formErrors.description}
                helperText={formErrors.description?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />

          <WishlistModeNotice mode={wishlist.mode} locked />

          <Button type="submit" loading={isSubmitting} className="max-sm:w-full sm:self-end">
            <Save /> Mettre à jour
          </Button>
        </form>
      </Card>

      {forSecretSanta && !wishlist.isPublic ? null : <PublicLinkSettings wishlist={wishlist} />}

      <ConfirmButton
        confirmTitle="Supprimer la liste"
        confirmText={
          <span>
            Êtes-vous sûr de vouloir supprimer la liste <b>{wishlist.title}</b> ?
          </span>
        }
        variant="destructive-ghost"
        destructive
        onClick={() => deleteWishlist()}
      >
        <Trash2 /> Supprimer la liste
      </ConfirmButton>
    </div>
  );
};
