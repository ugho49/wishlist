import type { ReactNode } from 'react';
import type { AdminWishlistDetail } from '../wishlist.types';

import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, List, Pencil, Save } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import z from 'zod';

import {
  rejectionMessage,
  rejectionPattern,
  useAdminRemoveWishlistCoOwnerMutation,
  useAdminRemoveWishlistLogoMutation,
  useAdminUpdateWishlistMutation,
  WishlistMode,
} from '../../../gql';
import { useToast } from '../../../hooks';
import { zodRequiredString } from '../../../utils/validation';
import { AdminSection } from '../../admin/AdminSection';
import { ConfirmButton } from '../../common/ConfirmButton';
import { RouterLink } from '../../common/RouterLink';
import { TextareaMarkdown } from '../../common/TextareaMarkdown';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { TextField } from '../../ui/field';
import { WISHLIST_MODE_LABELS } from '../wishlist-mode';
import { AdminWishlistManagementDialog } from './AdminWishlistManagementDialog';

type ManagementItemProps = {
  avatar: ReactNode;
  label: string;
  value: ReactNode;
  action?: ReactNode;
};

const ManagementItem = ({ avatar, label, value, action }: ManagementItemProps) => (
  <li className="flex flex-wrap items-center gap-3 py-3 md:gap-4">
    {avatar}
    <div className="min-w-0 flex-1">
      <p className="text-muted-foreground text-xs">{label}</p>
      <div className="wrap-anywhere flex flex-wrap items-baseline gap-x-2 font-medium text-sm">{value}</div>
    </div>
    {action}
  </li>
);

const RowHint = ({ children }: { children: ReactNode }) => (
  <span className="font-normal text-muted-foreground">{children}</span>
);

const schema = z.object({
  title: zodRequiredString().max(100, '100 caractères maximum'),
  description: z.string().max(2000, '2000 caractères maximum').optional(),
});

type FormFields = z.infer<typeof schema>;

type AdminWishlistInformationsProps = {
  wishlist: AdminWishlistDetail;
  onChanged: () => void;
};

const MODE_HINTS: Record<WishlistMode, string> = {
  [WishlistMode.Surprise]: 'Les gestionnaires ne voient pas les réservations',
  [WishlistMode.Shared]: 'Les gestionnaires voient tout',
};

/** Edit form and management actions (managers, mode, logo) of the admin wishlist page. */
export const AdminWishlistInformations = ({ wishlist, onChanged }: AdminWishlistInformationsProps) => {
  const { addToast } = useToast();
  const [managementDialogOpen, setManagementDialogOpen] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormFields>({
    resolver: zodResolver(schema),
    values: { title: wishlist.title, description: wishlist.description ?? undefined },
  });

  const { mutateAsync: updateWishlistMutation, isPending: loadingUpdate } = useAdminUpdateWishlistMutation({
    onError: () => addToast({ message: 'Impossible de modifier la liste', variant: 'error' }),
  });

  const { mutateAsync: removeLogoMutation, isPending: loadingRemoveLogo } = useAdminRemoveWishlistLogoMutation({
    onError: () => addToast({ message: 'Impossible de supprimer le logo', variant: 'error' }),
  });

  const { mutateAsync: removeCoOwnerMutation, isPending: loadingRemoveCoOwner } = useAdminRemoveWishlistCoOwnerMutation(
    {
      onError: () => addToast({ message: 'Impossible de retirer le co-propriétaire', variant: 'error' }),
    },
  );

  const loading = loadingUpdate || loadingRemoveLogo || loadingRemoveCoOwner;
  const ownerName = `${wishlist.owner.firstName} ${wishlist.owner.lastName}`;
  const coOwnerName = wishlist.coOwner ? `${wishlist.coOwner.firstName} ${wishlist.coOwner.lastName}` : '';

  const onSubmit = async (formValues: FormFields) => {
    const res = await updateWishlistMutation({
      id: wishlist.id,
      input: {
        title: formValues.title,
        description: formValues.description === '' ? undefined : formValues.description,
      },
    });
    match(res.adminUpdateWishlist)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Liste modifiée avec succès', variant: 'success' });
        onChanged();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const removeLogo = async () => {
    const res = await removeLogoMutation({ id: wishlist.id });
    match(res.adminRemoveWishlistLogo)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Logo supprimé', variant: 'success' });
        onChanged();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const removeCoOwner = async () => {
    const res = await removeCoOwnerMutation({ id: wishlist.id });
    match(res.adminRemoveWishlistCoOwner)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Co-propriétaire retiré', variant: 'success' });
        onChanged();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <div className="flex flex-col gap-4">
      <AdminSection>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 md:gap-6">
          <Controller
            control={control}
            name="title"
            render={({ field }) => (
              <TextField
                {...field}
                label="Titre"
                autoComplete="off"
                disabled={loading}
                placeholder="Le titre de la liste"
                error={!!errors.title}
                helperText={errors.title?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <TextareaMarkdown
                label="Description"
                autoComplete="off"
                maxLength={2000}
                placeholder="Une petite description ..."
                error={!!errors.description}
                helperText={errors.description?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                disabled={loading}
              />
            )}
          />

          <Button type="submit" loading={loadingUpdate} disabled={loading} className="md:self-start">
            <Save /> Mettre à jour
          </Button>
        </form>
      </AdminSection>

      <AdminSection>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg">Gestion</h2>
          <Button
            variant="outline"
            size="sm"
            className="max-md:h-10"
            disabled={loading}
            onClick={() => setManagementDialogOpen(true)}
          >
            <Pencil /> Modifier
          </Button>
        </div>
        <ul className="mt-2 -mb-3 divide-y">
          <ManagementItem
            avatar={<Avatar>{wishlist.mode === WishlistMode.Surprise ? <EyeOff /> : <Eye />}</Avatar>}
            label="Mode"
            value={
              <>
                {WISHLIST_MODE_LABELS[wishlist.mode]}
                <RowHint>{MODE_HINTS[wishlist.mode]}</RowHint>
              </>
            }
          />

          <ManagementItem
            avatar={<Avatar src={wishlist.owner.pictureUrl} />}
            label="Propriétaire"
            value={
              <>
                <RouterLink to="/admin/users/$userId" params={{ userId: wishlist.owner.id }}>
                  {ownerName}
                </RouterLink>
                <RowHint>{wishlist.owner.email}</RowHint>
              </>
            }
          />

          <ManagementItem
            avatar={<Avatar src={wishlist.coOwner?.pictureUrl} />}
            label="Co-propriétaire"
            value={
              wishlist.coOwner ? (
                <>
                  <RouterLink to="/admin/users/$userId" params={{ userId: wishlist.coOwner.id }}>
                    {coOwnerName}
                  </RouterLink>
                  <RowHint>{wishlist.coOwner.email}</RowHint>
                </>
              ) : (
                <RowHint>
                  {wishlist.mode === WishlistMode.Shared
                    ? 'Aucun'
                    : "Aucun — le mode surprise n'autorise pas de co-propriétaire"}
                </RowHint>
              )
            }
            action={
              wishlist.coOwner ? (
                <ConfirmButton
                  confirmTitle="Retirer le co-propriétaire"
                  confirmText={`${coOwnerName} ne pourra plus gérer cette liste. Continuer ?`}
                  variant="destructive-ghost"
                  size="sm"
                  destructive
                  disabled={loading}
                  loading={loadingRemoveCoOwner}
                  onClick={() => void removeCoOwner()}
                >
                  Retirer
                </ConfirmButton>
              ) : undefined
            }
          />

          <ManagementItem
            avatar={
              <Avatar src={wishlist.logoUrl}>
                <List />
              </Avatar>
            }
            label="Logo"
            value={<RowHint>{wishlist.logoUrl ? 'Logo personnalisé' : 'Aucun logo'}</RowHint>}
            action={
              wishlist.logoUrl ? (
                <ConfirmButton
                  confirmTitle="Supprimer le logo"
                  confirmText="Le logo de cette liste sera supprimé définitivement. Continuer ?"
                  variant="destructive-ghost"
                  size="sm"
                  destructive
                  disabled={loading}
                  loading={loadingRemoveLogo}
                  onClick={() => void removeLogo()}
                >
                  Supprimer
                </ConfirmButton>
              ) : undefined
            }
          />
        </ul>
      </AdminSection>

      <AdminWishlistManagementDialog
        open={managementDialogOpen}
        wishlist={wishlist}
        onClose={() => setManagementDialogOpen(false)}
        onChanged={onChanged}
      />
    </div>
  );
};
