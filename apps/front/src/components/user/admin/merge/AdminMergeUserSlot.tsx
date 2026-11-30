import type { UserId } from '@wishlist/common';

import { Avatar, Button, Chip, Skeleton } from '@mui/material';
import { styled } from '@mui/material/styles';
import { DateTime } from 'luxon';

import { UserAuthorities, useAdminUserDetailQuery } from '../../../../gql';
import { AdminUserPicker } from '../AdminUserPicker';

const SlotRoot = styled('section', { shouldForwardProp: prop => prop !== 'tone' })<{ tone: 'keep' | 'drop' }>(
  ({ theme, tone }) => ({
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1.5),
    padding: theme.spacing(2),
    borderRadius: theme.shape.borderRadius,
    border: `1px solid ${tone === 'keep' ? theme.palette.primary.light : theme.palette.error.light}`,
    backgroundColor: tone === 'keep' ? theme.palette.grey[50] : theme.palette.background.paper,
  }),
);

const SlotTitle = styled('h2')(({ theme }) => ({
  margin: 0,
  fontSize: '0.75rem',
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: theme.palette.text.secondary,
}));

const SlotHint = styled('p')(({ theme }) => ({
  margin: 0,
  marginTop: theme.spacing(-1),
  fontSize: '0.75rem',
  color: theme.palette.text.secondary,
}));

const Identity = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  minWidth: 0,
}));

const IdentityText = styled('div')({
  minWidth: 0,
  flex: 1,
});

const IdentityName = styled('p')(({ theme }) => ({
  margin: 0,
  fontWeight: 600,
  color: theme.palette.text.primary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const IdentityMeta = styled('p')(({ theme }) => ({
  margin: 0,
  fontSize: '0.8125rem',
  color: theme.palette.text.secondary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const ChipsRow = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(0.5),
}));

type AdminMergeUserSlotProps = {
  title: string;
  hint: string;
  tone: 'keep' | 'drop';
  userId?: UserId;
  excludedUserId?: UserId;
  disabled?: boolean;
  onChange: (userId: UserId | undefined) => void;
};

export const AdminMergeUserSlot = ({
  title,
  hint,
  tone,
  userId,
  excludedUserId,
  disabled,
  onChange,
}: AdminMergeUserSlotProps) => (
  <SlotRoot tone={tone} aria-label={title}>
    <SlotTitle>{title}</SlotTitle>
    <SlotHint>{hint}</SlotHint>
    {userId ? (
      <SelectedUser userId={userId} disabled={disabled} onClear={() => onChange(undefined)} />
    ) : (
      <AdminUserPicker
        excludedUserIds={excludedUserId ? [excludedUserId] : []}
        disabled={disabled}
        onSelect={user => onChange(user.id)}
      />
    )}
  </SlotRoot>
);

const SelectedUser = ({ userId, disabled, onClear }: { userId: UserId; disabled?: boolean; onClear: () => void }) => {
  const { data, isLoading } = useAdminUserDetailQuery({ userId }, { select: d => d.adminUser });
  const user = data?.__typename === 'UserFull' ? data : undefined;

  if (isLoading) {
    return <Skeleton variant="rounded" height={56} />;
  }

  if (!user) {
    return (
      <>
        <IdentityMeta>Utilisateur introuvable</IdentityMeta>
        <Button size="small" variant="outlined" onClick={onClear}>
          Choisir un autre compte
        </Button>
      </>
    );
  }

  const isAdmin =
    user.authorities.includes(UserAuthorities.RoleAdmin) || user.authorities.includes(UserAuthorities.RoleSuperadmin);

  return (
    <>
      <Identity>
        <Avatar src={user.pictureUrl ?? undefined}>{user.firstName.substring(0, 1).toUpperCase()}</Avatar>
        <IdentityText>
          <IdentityName>
            {user.firstName} {user.lastName}
          </IdentityName>
          <IdentityMeta>{user.email}</IdentityMeta>
          <IdentityMeta>Inscrit le {DateTime.fromISO(user.createdAt).toLocaleString(DateTime.DATE_MED)}</IdentityMeta>
        </IdentityText>
        <Button size="small" onClick={onClear} disabled={disabled}>
          Changer
        </Button>
      </Identity>
      <ChipsRow>
        <Chip
          size="small"
          color={user.isEnabled ? 'success' : 'default'}
          label={user.isEnabled ? 'Actif' : 'Désactivé'}
        />
        {isAdmin ? <Chip size="small" color="primary" label="Admin" /> : null}
      </ChipsRow>
    </>
  );
};
