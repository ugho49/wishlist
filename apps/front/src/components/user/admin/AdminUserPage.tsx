import type { UserId } from '@wishlist/common';
import type { RootState } from '../../../core/store';
import type { EventKind } from '../../../gql';
import type { AdminUserDetail } from './admin-user.types';

import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import {
  Bell,
  BellRing,
  CalendarDays,
  CircleUserRound,
  Link2,
  List,
  MailWarning,
  Merge,
  MonitorSmartphone,
} from 'lucide-react';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { match } from 'ts-pattern';

import { uploadAdminUserPicture } from '../../../api/upload';
import {
  isRejection,
  rejectionMessage,
  rejectionPattern,
  UserAuthorities,
  useAdminRemoveUserPictureMutation,
  useAdminUpdateUserProfileMutation,
  useAdminUserDetailQuery,
} from '../../../gql';
import { useSettle } from '../../../hooks';
import { UserFacingError } from '../../../utils/user-facing-error';
import { AdminPageHeader } from '../../admin/AdminPageHeader';
import { AdminSection } from '../../admin/AdminSection';
import { AdminTabs } from '../../admin/AdminTabs';
import { ConfirmButton } from '../../common/ConfirmButton';
import { Loader } from '../../common/Loader';
import { AdminListEvents } from '../../event/admin/AdminListEvents';
import { AdminUserNotifications } from '../../notifications/admin/AdminUserNotifications';
import { Alert } from '../../ui/alert';
import { Avatar } from '../../ui/avatar';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { AdminListWishlistsForUser } from '../../wishlist/admin/AdminListWishlistsForUser';
import { AvatarUpdateButton } from '../AvatarUpdateButton';
import { AdminAccessToggle } from './AdminAccessToggle';
import { AdminListUserAccounts } from './AdminListUserAccounts';
import { AdminListUserSessions } from './AdminListUserSessions';
import { AdminUserInformations } from './AdminUserInformations';
import { AdminUserTab } from './admin-user-tab';
import { emailVerificationOf, VERIFIED_AT_SIGN_UP_HINT } from './email-verification';
import { UpdatePasswordModal } from './UpdatePasswordModal';

const mapState = (state: RootState) => state.auth;

const userTabs = [
  { value: AdminUserTab.profile, label: 'Profil', icon: <CircleUserRound /> },
  { value: AdminUserTab.accounts, label: 'Comptes', icon: <Link2 /> },
  { value: AdminUserTab.sessions, label: 'Sessions', icon: <MonitorSmartphone /> },
  { value: AdminUserTab.notifications, label: 'Notifications', icon: <Bell /> },
  { value: AdminUserTab.events, label: 'Évènements', icon: <CalendarDays /> },
  { value: AdminUserTab.wishlists, label: 'Listes', icon: <List /> },
];

type AdminUserPageProps = {
  userId: UserId;
};

export const AdminUserPage = ({ userId }: AdminUserPageProps) => {
  const { data, isLoading } = useAdminUserDetailQuery({ userId }, { select: d => d.adminUser });

  return (
    <Loader loading={isLoading}>
      {data && isRejection(data) && <Alert severity="error">{rejectionMessage(data)}</Alert>}
      {data?.__typename === 'UserFull' && <AdminUser user={data} />}
    </Loader>
  );
};

const AdminUser = ({ user }: { user: AdminUserDetail }) => {
  const userId = user.id;
  const settle = useSettle();
  const { user: currentUser } = useSelector(mapState);
  const queryClient = useQueryClient();
  const [updatePasswordModalOpen, setUpdatePasswordModalOpen] = useState(false);
  const { eventPage, eventSearch, eventKind, wishlistPage, tab } = useSearch({
    from: '/_authenticated/_with-layout/admin/users/$userId',
  });
  const navigate = useNavigate({ from: '/admin/users/$userId' });

  const changeEventPage = (page: number) => {
    void navigate({ search: prev => ({ ...prev, eventPage: page }), replace: true });
  };

  const changeEventSearch = (search: string) => {
    void navigate({ search: prev => ({ ...prev, eventPage: 1, eventSearch: search }), replace: true });
  };

  const changeEventKind = (kind: EventKind) => {
    void navigate({ search: prev => ({ ...prev, eventPage: 1, eventKind: kind }), replace: true });
  };

  const invalidateUser = () => queryClient.invalidateQueries({ queryKey: useAdminUserDetailQuery.getKey({ userId }) });

  // Stays pending until the page shows the change
  const { mutateAsync: updateUser, isPending: togglingUser } = useAdminUpdateUserProfileMutation({
    onSuccess: invalidateUser,
  });
  const { mutateAsync: removeUserPicture } = useAdminRemoveUserPictureMutation();

  const isCurrentUser = currentUser?.id === userId;
  const isSuperAdmin = user.authorities.includes(UserAuthorities.RoleSuperadmin);
  const isAdmin = user.authorities.includes(UserAuthorities.RoleAdmin);
  const canManageTarget = !isSuperAdmin && (Boolean(currentUser?.isSuperAdmin) || !isAdmin);
  const canEditUser = !isCurrentUser && canManageTarget;
  const canToggleAdmin = Boolean(currentUser?.isSuperAdmin) && !isCurrentUser && !isSuperAdmin;
  const readOnlyMessage = match({ canEditUser, isCurrentUser, isSuperAdmin })
    .with({ canEditUser: true }, () => undefined)
    .with({ isCurrentUser: true }, () => undefined)
    .with({ isSuperAdmin: true }, () => 'Un super-admin ne peut pas être modifié.')
    .otherwise(() => 'Vous ne pouvez pas modifier un autre admin.');
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Utilisateur';
  const roleChip = match({ isSuperAdmin, isAdmin })
    .with({ isSuperAdmin: true }, () => <Badge variant="warning">Super-admin</Badge>)
    .with({ isAdmin: true }, () => <Badge variant="primary">Admin</Badge>)
    .otherwise(() => null);

  const emailVerification = emailVerificationOf(user);

  const setUserEnabled = (isEnabled: boolean) =>
    settle(updateUser({ userId, input: { isEnabled } }), {
      success: isEnabled ? 'Utilisateur activé' : 'Utilisateur désactivé',
    });

  return (
    <>
      <UpdatePasswordModal
        userId={userId}
        open={updatePasswordModalOpen}
        onClose={() => setUpdatePasswordModalOpen(false)}
      />

      <AdminPageHeader
        title={displayName}
        breadcrumbs={[
          { label: 'Admin', to: '/admin' },
          { label: 'Utilisateurs', to: '/admin/users' },
          { label: displayName },
        ]}
        avatar={
          canEditUser ? (
            <AvatarUpdateButton
              compact
              size="88px"
              pictureUrl={user.pictureUrl ?? undefined}
              accounts={[]}
              onPictureUpdated={() => void invalidateUser()}
              uploadPictureHandler={file => uploadAdminUserPicture(userId, file)}
              updatePictureFromAccountHandler={() => Promise.resolve()}
              deletePictureHandler={async () => {
                const res = await removeUserPicture({ userId });
                match(res.adminRemoveUserPicture)
                  .with({ __typename: 'VoidOutput' }, () => undefined)
                  .with(rejectionPattern, rejection => {
                    throw new UserFacingError(rejectionMessage(rejection));
                  })
                  .exhaustive();
              }}
            />
          ) : (
            <Avatar src={user.pictureUrl} className="size-22 text-3xl">
              {displayName.substring(0, 1).toUpperCase()}
            </Avatar>
          )
        }
        chips={
          <>
            <Badge variant={user.isEnabled ? 'success' : 'neutral'}>{user.isEnabled ? 'Actif' : 'Désactivé'}</Badge>
            {roleChip}
            {emailVerification.status === 'unverified' ? (
              <Badge variant="warning">
                <MailWarning /> Email non validé
              </Badge>
            ) : null}
            {user.pushDevices.length > 0 ? (
              <Badge variant="outline">
                <BellRing /> Push activé
              </Badge>
            ) : null}
          </>
        }
        meta={
          <>
            {user.email} · Inscrit le {DateTime.fromISO(user.createdAt).toLocaleString(DateTime.DATETIME_MED)}
            {emailVerification.status === 'verified' ? ` · Email validé le ${emailVerification.date}` : null}
            {emailVerification.status === 'verified-at-sign-up' ? (
              <span className="block text-xs">Email validé dès l'inscription. {VERIFIED_AT_SIGN_UP_HINT}.</span>
            ) : null}
          </>
        }
        actions={
          isCurrentUser ? undefined : (
            <>
              <ConfirmButton
                confirmTitle={user.isEnabled ? "Désactiver l'utilisateur" : "Activer l'utilisateur"}
                confirmText={
                  user.isEnabled
                    ? 'Êtes-vous sûr de vouloir désactiver cet utilisateur ?'
                    : 'Êtes-vous sûr de vouloir activer cet utilisateur ?'
                }
                onClick={() => void setUserEnabled(!user.isEnabled)}
                disabled={togglingUser || !canEditUser}
                size="sm"
                variant={user.isEnabled ? 'destructive-outline' : 'outline'}
                destructive={user.isEnabled}
              >
                {user.isEnabled ? 'Désactiver' : 'Activer'}
              </ConfirmButton>
              <Button
                variant="outline"
                size="sm"
                disabled={togglingUser || !canEditUser}
                onClick={() => setUpdatePasswordModalOpen(true)}
              >
                Changer le mot de passe
              </Button>
              <Button asChild variant="outline" size="sm" disabled={togglingUser || !canEditUser}>
                <Link to="/admin/users/merge" search={{ targetId: userId }} disabled={togglingUser || !canEditUser}>
                  <Merge /> Fusionner
                </Link>
              </Button>
            </>
          )
        }
      />

      {readOnlyMessage ? (
        <Alert severity="info" className="mb-4">
          {readOnlyMessage}
        </Alert>
      ) : null}

      <AdminTabs
        value={tab}
        tabs={userTabs}
        onChange={newTab => void navigate({ search: prev => ({ ...prev, tab: newTab }), replace: true })}
      >
        {tab === AdminUserTab.profile && (
          <AdminSection footer={canToggleAdmin ? <AdminAccessToggle userId={userId} isAdmin={isAdmin} /> : undefined}>
            <AdminUserInformations user={user} readOnly={!canEditUser} />
          </AdminSection>
        )}

        {tab === AdminUserTab.accounts && <AdminListUserAccounts accounts={user.accounts} />}

        {tab === AdminUserTab.sessions && (
          <AdminListUserSessions userId={userId} sessions={user.sessions} readOnly={!canEditUser} />
        )}

        {tab === AdminUserTab.notifications && (
          <AdminUserNotifications pushDevices={user.pushDevices} preferences={user.notificationPreferences} />
        )}

        {tab === AdminUserTab.events && (
          <AdminListEvents
            userId={userId}
            currentPage={eventPage}
            search={eventSearch}
            kind={eventKind}
            changeCurrentPage={changeEventPage}
            changeSearch={changeEventSearch}
            changeKind={changeEventKind}
          />
        )}

        {tab === AdminUserTab.wishlists && (
          <AdminListWishlistsForUser
            userId={userId}
            currentPage={wishlistPage}
            changeCurrentPage={page =>
              void navigate({ search: prev => ({ ...prev, wishlistPage: page }), replace: true })
            }
          />
        )}
      </AdminTabs>
    </>
  );
};
