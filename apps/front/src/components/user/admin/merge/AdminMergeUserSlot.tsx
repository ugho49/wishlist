import type { UserId } from '@wishlist/common';

import { DateTime } from 'luxon';

import { UserAuthorities, useAdminUserDetailQuery } from '../../../../gql';
import { cn } from '../../../../utils/cn';
import { Avatar } from '../../../ui/avatar';
import { Badge } from '../../../ui/badge';
import { Button } from '../../../ui/button';
import { Skeleton } from '../../../ui/feedback';
import { AdminUserPicker } from '../AdminUserPicker';

const META_CLASSES = 'truncate text-muted-foreground text-xs';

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
  <section
    aria-label={title}
    className={cn(
      'flex min-w-0 flex-1 flex-col gap-3 rounded-2xl border p-4',
      tone === 'keep' ? 'border-primary/40 bg-primary/5' : 'border-destructive/40',
    )}
  >
    <div>
      <h2 className="text-base">{title}</h2>
      <p className="mt-0.5 text-muted-foreground text-xs">{hint}</p>
    </div>
    {userId ? (
      <SelectedUser userId={userId} disabled={disabled} onClear={() => onChange(undefined)} />
    ) : (
      <AdminUserPicker
        excludedUserIds={excludedUserId ? [excludedUserId] : []}
        disabled={disabled}
        onSelect={user => onChange(user.id)}
      />
    )}
  </section>
);

const SelectedUser = ({ userId, disabled, onClear }: { userId: UserId; disabled?: boolean; onClear: () => void }) => {
  const { data, isLoading } = useAdminUserDetailQuery({ userId }, { select: d => d.adminUser });
  const user = data?.__typename === 'UserFull' ? data : undefined;

  if (isLoading) {
    return <Skeleton className="h-14 w-full" />;
  }

  if (!user) {
    return (
      <>
        <p className="text-muted-foreground text-sm">Utilisateur introuvable</p>
        <Button variant="outline" onClick={onClear}>
          Choisir un autre compte
        </Button>
      </>
    );
  }

  const isAdmin =
    user.authorities.includes(UserAuthorities.RoleAdmin) || user.authorities.includes(UserAuthorities.RoleSuperadmin);

  return (
    <>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar src={user.pictureUrl}>{user.firstName.substring(0, 1).toUpperCase()}</Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">
            {user.firstName} {user.lastName}
          </p>
          <p className={META_CLASSES}>{user.email}</p>
          <p className={META_CLASSES}>
            Inscrit le {DateTime.fromISO(user.createdAt).toLocaleString(DateTime.DATE_MED)}
          </p>
        </div>
        <Button variant="ghost" size="sm" className="max-md:h-10" onClick={onClear} disabled={disabled}>
          Changer
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Badge variant={user.isEnabled ? 'success' : 'neutral'}>{user.isEnabled ? 'Actif' : 'Désactivé'}</Badge>
        {isAdmin ? <Badge variant="primary">Admin</Badge> : null}
      </div>
    </>
  );
};
