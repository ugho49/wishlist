import type { UserId } from '@wishlist/common';
import type { FormEvent, ReactNode } from 'react';
import type { AdminWishlistDetail } from '../wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { match } from 'ts-pattern';

import {
  BusinessRuleCode,
  rejectionMessage,
  rejectionPattern,
  useAdminUpdateWishlistManagementMutation,
  WishlistMode,
} from '../../../gql';
import { useToast } from '../../../hooks';
import { Alert } from '../../ui/alert';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { Dialog } from '../../ui/dialog';
import { SegmentedControl } from '../../ui/toggle-group';
import { AdminUserPicker } from '../../user/admin/AdminUserPicker';
import { WISHLIST_MODE_LABELS } from '../wishlist-mode';

type ManagedUser = {
  id: UserId;
  firstName: string;
  lastName: string;
  email: string;
  pictureUrl?: string | null;
};

const MODE_HINTS: Record<WishlistMode, string> = {
  [WishlistMode.Surprise]:
    'Les gestionnaires ne voient ni qui réserve quoi, ni les idées ajoutées par les autres. Pas de co-propriétaire.',
  [WishlistMode.Shared]: 'Les gestionnaires voient tout, comme les participants. Un co-propriétaire est possible.',
};

const FORM_ID = 'admin-wishlist-management';

const Field = ({ legend, children }: { legend: string; children: ReactNode }) => (
  <fieldset className="flex min-w-0 flex-col gap-2">
    <legend className="mb-2 font-medium text-sm">{legend}</legend>
    {children}
  </fieldset>
);

const FieldHint = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground text-sm">{children}</p>
);

type SelectedUserProps = {
  user: ManagedUser;
  disabled?: boolean;
  onChange: () => void;
  onRemove?: () => void;
};

const SelectedUser = ({ user, disabled, onChange, onRemove }: SelectedUserProps) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-muted p-3">
    <Avatar src={user.pictureUrl} />
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium text-sm">
        {user.firstName} {user.lastName}
      </p>
      <p className="truncate text-muted-foreground text-xs">{user.email}</p>
    </div>
    <div className="flex shrink-0 max-md:*:h-10">
      <Button variant="ghost" size="sm" onClick={onChange} disabled={disabled}>
        Changer
      </Button>
      {onRemove ? (
        <Button variant="destructive-ghost" size="sm" onClick={onRemove} disabled={disabled}>
          Retirer
        </Button>
      ) : null}
    </div>
  </div>
);

type AdminWishlistManagementDialogProps = {
  open: boolean;
  wishlist: AdminWishlistDetail;
  onClose: () => void;
  onChanged: () => void;
};

/** Admin dialog to hand a list to other managers (owner, co-owner) and switch its mode, saved in one go. */
export const AdminWishlistManagementDialog = ({ open, ...props }: AdminWishlistManagementDialogProps) =>
  // Mounted on open only, so the form starts from the current managers every time
  open ? <ManagementDialog {...props} /> : null;

const ManagementDialog = ({ wishlist, onClose, onChanged }: Omit<AdminWishlistManagementDialogProps, 'open'>) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [mode, setMode] = useState<WishlistMode>(wishlist.mode);
  const [owner, setOwner] = useState<ManagedUser>(wishlist.owner);
  const [coOwner, setCoOwner] = useState<ManagedUser | undefined>(wishlist.coOwner ?? undefined);
  const [editingOwner, setEditingOwner] = useState(false);
  const [editingCoOwner, setEditingCoOwner] = useState(false);

  const { mutateAsync: updateManagementMutation, isPending: loading } = useAdminUpdateWishlistManagementMutation({
    onError: () => addToast({ message: 'Impossible de modifier la gestion de la liste', variant: 'error' }),
  });

  // The co-owner is kept while toggling the mode, but a list in surprise mode is saved without it
  const effectiveCoOwner = mode === WishlistMode.Shared ? coOwner : undefined;
  const coOwnerDropped = mode === WishlistMode.Surprise && wishlist.coOwner;
  const hasChanges =
    mode !== wishlist.mode || owner.id !== wishlist.owner.id || effectiveCoOwner?.id !== wishlist.coOwner?.id;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await updateManagementMutation({
      id: wishlist.id,
      input: { ownerId: owner.id, coOwnerId: effectiveCoOwner?.id ?? null, mode },
    });
    match(res.adminUpdateWishlistManagement)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Gestion de la liste modifiée', variant: 'success' });
        // The list moves between the users' admin pages when its managers change
        void queryClient.invalidateQueries({ queryKey: ['AdminListWishlistsForUser'] });
        onChanged();
        onClose();
      })
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.InvalidWishlistManagement }, () =>
        addToast({
          message: "Le co-propriétaire doit être différent du propriétaire, et le mode surprise n'en autorise pas",
          variant: 'error',
        }),
      )
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const renderCoOwnerField = () => {
    if (mode === WishlistMode.Surprise) {
      return <FieldHint>Le mode surprise n'autorise pas de co-propriétaire.</FieldHint>;
    }

    if (coOwner && !editingCoOwner) {
      return (
        <SelectedUser
          user={coOwner}
          disabled={loading}
          onChange={() => setEditingCoOwner(true)}
          onRemove={() => setCoOwner(undefined)}
        />
      );
    }

    return (
      <AdminUserPicker
        label={coOwner ? 'Nouveau co-propriétaire' : 'Ajouter un co-propriétaire'}
        autoFocus={editingCoOwner}
        disabled={loading}
        excludedUserIds={coOwner ? [owner.id, coOwner.id] : [owner.id]}
        onSelect={user => {
          setCoOwner(user);
          setEditingCoOwner(false);
        }}
      />
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      mobile="fullscreen"
      title="Modifier la gestion"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button type="submit" form={FORM_ID} loading={loading} disabled={!hasChanges}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-6">
        <Field legend="Mode">
          <SegmentedControl
            aria-label="Mode de la liste"
            fullWidth
            value={mode}
            onChange={setMode}
            disabled={loading}
            options={[
              {
                value: WishlistMode.Surprise,
                label: (
                  <>
                    <EyeOff /> {WISHLIST_MODE_LABELS[WishlistMode.Surprise]}
                  </>
                ),
              },
              {
                value: WishlistMode.Shared,
                label: (
                  <>
                    <Eye /> {WISHLIST_MODE_LABELS[WishlistMode.Shared]}
                  </>
                ),
              },
            ]}
          />
          <FieldHint>{MODE_HINTS[mode]}</FieldHint>
        </Field>

        <Field legend="Propriétaire">
          {editingOwner ? (
            <AdminUserPicker
              label="Nouveau propriétaire"
              autoFocus
              disabled={loading}
              excludedUserIds={effectiveCoOwner ? [owner.id, effectiveCoOwner.id] : [owner.id]}
              onSelect={user => {
                setOwner(user);
                // The co-owner kept aside in surprise mode cannot become the owner as well
                if (coOwner?.id === user.id) setCoOwner(undefined);
                setEditingOwner(false);
              }}
            />
          ) : (
            <SelectedUser user={owner} disabled={loading} onChange={() => setEditingOwner(true)} />
          )}
        </Field>

        <Field legend="Co-propriétaire">{renderCoOwnerField()}</Field>

        {coOwnerDropped ? (
          <Alert severity="warning">
            {wishlist.coOwner?.firstName} {wishlist.coOwner?.lastName} ne sera plus co-propriétaire : le mode surprise
            n'en autorise pas.
          </Alert>
        ) : null}

        {owner.id === wishlist.owner.id ? null : (
          <Alert severity="info">
            {owner.firstName} {owner.lastName} deviendra propriétaire de la liste.
            {effectiveCoOwner?.id === wishlist.owner.id
              ? null
              : ` ${wishlist.owner.firstName} ${wishlist.owner.lastName} ne pourra plus la gérer.`}
          </Alert>
        )}
      </form>
    </Dialog>
  );
};
