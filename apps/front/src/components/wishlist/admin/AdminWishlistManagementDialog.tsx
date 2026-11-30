import type { UserId } from '@wishlist/common';
import type { FormEvent } from 'react';
import type { AdminWishlistDetail } from '../wishlist.types';

import PersonIcon from '@mui/icons-material/Person';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Avatar,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { styled, useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useQueryClient } from '@tanstack/react-query';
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

const Field = styled('fieldset')(({ theme }) => ({
  margin: 0,
  padding: 0,
  border: 0,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
}));

const FieldLegend = styled('legend')(({ theme }) => ({
  padding: 0,
  marginBottom: theme.spacing(1),
  fontSize: '0.875rem',
  fontWeight: 600,
  color: theme.palette.text.primary,
}));

const FieldHint = styled('p')(({ theme }) => ({
  margin: 0,
  fontSize: '0.8125rem',
  color: theme.palette.text.secondary,
}));

const ModeToggleGroup = styled(ToggleButtonGroup)(({ theme }) => ({
  '& .MuiToggleButton-root': {
    flex: 1,
    gap: theme.spacing(1),
    textTransform: 'none',
  },
}));

const UserRow = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  padding: theme.spacing(1, 1.5),
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.grey[50],
  minWidth: 0,
}));

const UserCopy = styled('div')({
  flex: 1,
  minWidth: 0,
});

const UserName = styled('p')(({ theme }) => ({
  margin: 0,
  fontWeight: 600,
  fontSize: '0.875rem',
  color: theme.palette.text.primary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const UserEmail = styled('p')(({ theme }) => ({
  margin: 0,
  fontSize: '0.8125rem',
  color: theme.palette.text.secondary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const UserActions = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(0.5),
  flexShrink: 0,
}));

type SelectedUserProps = {
  user: ManagedUser;
  disabled?: boolean;
  onChange: () => void;
  onRemove?: () => void;
};

const SelectedUser = ({ user, disabled, onChange, onRemove }: SelectedUserProps) => (
  <UserRow>
    <Avatar src={user.pictureUrl ?? undefined}>
      <PersonIcon />
    </Avatar>
    <UserCopy>
      <UserName>
        {user.firstName} {user.lastName}
      </UserName>
      <UserEmail>{user.email}</UserEmail>
    </UserCopy>
    <UserActions>
      <Button size="small" onClick={onChange} disabled={disabled}>
        Changer
      </Button>
      {onRemove ? (
        <Button size="small" color="error" onClick={onRemove} disabled={disabled}>
          Retirer
        </Button>
      ) : null}
    </UserActions>
  </UserRow>
);

type AdminWishlistManagementDialogProps = {
  open: boolean;
  wishlist: AdminWishlistDetail;
  onClose: () => void;
  onChanged: () => void;
};

/** Admin dialog to hand a list to other managers (owner, co-owner) and switch its mode, saved in one go. */
export const AdminWishlistManagementDialog = ({ open, ...props }: AdminWishlistManagementDialogProps) => {
  const theme = useTheme();
  const smallScreen = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog open={open} onClose={props.onClose} fullWidth maxWidth="sm" fullScreen={smallScreen}>
      {/* Mounted on open only, so the form starts from the current managers every time */}
      {open ? <ManagementForm {...props} /> : null}
    </Dialog>
  );
};

const ManagementForm = ({ wishlist, onClose, onChanged }: Omit<AdminWishlistManagementDialogProps, 'open'>) => {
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
    <Stack component="form" onSubmit={onSubmit} sx={{ height: '100%' }}>
      <DialogTitle>Modifier la gestion</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 3, pt: 1 }}>
          <Field>
            <FieldLegend>Mode</FieldLegend>
            <ModeToggleGroup
              value={mode}
              exclusive
              fullWidth
              size="small"
              disabled={loading}
              onChange={(_, value: WishlistMode | null) => {
                if (value) setMode(value);
              }}
              aria-label="Mode de la liste"
            >
              <ToggleButton value={WishlistMode.Surprise}>
                <VisibilityOffOutlinedIcon fontSize="small" />
                {WISHLIST_MODE_LABELS[WishlistMode.Surprise]}
              </ToggleButton>
              <ToggleButton value={WishlistMode.Shared}>
                <VisibilityOutlinedIcon fontSize="small" />
                {WISHLIST_MODE_LABELS[WishlistMode.Shared]}
              </ToggleButton>
            </ModeToggleGroup>
            <FieldHint>{MODE_HINTS[mode]}</FieldHint>
          </Field>

          <Field>
            <FieldLegend>Propriétaire</FieldLegend>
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

          <Field>
            <FieldLegend>Co-propriétaire</FieldLegend>
            {renderCoOwnerField()}
          </Field>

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
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Annuler
        </Button>
        <Button variant="contained" type="submit" loading={loading} disabled={!hasChanges || loading}>
          Enregistrer
        </Button>
      </DialogActions>
    </Stack>
  );
};
