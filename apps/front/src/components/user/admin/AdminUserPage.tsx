import type { UserId, UserSessionId } from '@wishlist/common';
import type { FormEvent } from 'react';
import type { RootState } from '../../../core/store';

import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { AdminListEvents } from '@wishlist/front-components/event/admin/AdminListEvents';
import {
  Bell,
  BellRing,
  CalendarDays,
  CircleUserRound,
  Link2,
  List,
  Merge,
  MonitorSmartphone,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { DateTime } from 'luxon';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { match } from 'ts-pattern';

import { uploadAdminUserPicture } from '../../../api/upload';
import {
  isRejection,
  rejectionMessage,
  rejectionPattern,
  UserAuthorities,
  useAdminRemoveUserPictureMutation,
  useAdminRevokeAllUserSessionsMutation,
  useAdminRevokeUserSessionMutation,
  useAdminSetUserAdminMutation,
  useAdminUpdateUserProfileMutation,
  useAdminUserDetailQuery,
} from '../../../gql';
import { useToast } from '../../../hooks';
import { cn } from '../../../utils/cn';
import { UserFacingError } from '../../../utils/user-facing-error';
import { AdminPageHeader } from '../../admin/AdminPageHeader';
import { AdminSection } from '../../admin/AdminSection';
import { AdminTabs } from '../../admin/AdminTabs';
import { CharsRemaining } from '../../common/CharsRemaining';
import { ConfirmButton } from '../../common/ConfirmButton';
import { WishlistDatePicker } from '../../common/DatePicker';
import { Loader } from '../../common/Loader';
import { AdminUserNotifications } from '../../notifications/admin/AdminUserNotifications';
import { formatSignupSource } from '../../onboarding/signup-source';
import { Alert } from '../../ui/alert';
import { Avatar } from '../../ui/avatar';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Switch } from '../../ui/choice';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { TextField } from '../../ui/field';
import { AdminListWishlistsForUser } from '../../wishlist/admin/AdminListWishlistsForUser';
import { AvatarUpdateButton } from '../AvatarUpdateButton';
import { AdminListUserAccounts } from './AdminListUserAccounts';
import { AdminListUserSessions } from './AdminListUserSessions';
import { UpdatePasswordModal } from './UpdatePasswordModal';

const mapState = (state: RootState) => state.auth;

export enum AdminUserTab {
  profile = 'profile',
  accounts = 'accounts',
  sessions = 'sessions',
  notifications = 'notifications',
  events = 'events',
  wishlists = 'wishlists',
}

const userTabs = [
  { value: AdminUserTab.profile, label: 'Profil', icon: <CircleUserRound /> },
  { value: AdminUserTab.accounts, label: 'Comptes', icon: <Link2 /> },
  { value: AdminUserTab.sessions, label: 'Sessions', icon: <MonitorSmartphone /> },
  { value: AdminUserTab.notifications, label: 'Notifications', icon: <Bell /> },
  { value: AdminUserTab.events, label: 'Évènements', icon: <CalendarDays /> },
  { value: AdminUserTab.wishlists, label: 'Listes', icon: <List /> },
];

interface AdminUserPageProps {
  userId: UserId;
}

export const AdminUserPage = ({ userId }: AdminUserPageProps) => {
  const { addToast } = useToast();
  const { user: currentUser } = useSelector(mapState);
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [pictureUrl, setPictureUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [birthday, setBirthday] = useState<DateTime | null>(null);
  const [updatePasswordModalOpen, setUpdatePasswordModalOpen] = useState(false);
  const { eventPage, eventSearch, wishlistPage, tab } = useSearch({
    from: '/_authenticated/_with-layout/admin/users/$userId',
  });
  const navigate = useNavigate({ from: '/admin/users/$userId' });

  const changeEventPage = (page: number) => {
    void navigate({ search: prev => ({ ...prev, eventPage: page }), replace: true });
  };

  const changeEventSearch = (search: string) => {
    void navigate({ search: prev => ({ ...prev, eventPage: 1, eventSearch: search }), replace: true });
  };

  const { data, isLoading: loadingUser } = useAdminUserDetailQuery({ userId }, { select: d => d.adminUser });
  const value = data?.__typename === 'UserFull' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const { mutateAsync: updateUser } = useAdminUpdateUserProfileMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
    onSettled: () => setLoading(false),
  });
  const { mutateAsync: removeUserPicture } = useAdminRemoveUserPictureMutation();
  const { mutateAsync: revokeSession, isPending: revokingSession } = useAdminRevokeUserSessionMutation();
  const { mutateAsync: revokeAllSessions, isPending: revokingAllSessions } = useAdminRevokeAllUserSessionsMutation();
  const { mutateAsync: setUserAdminStatus, isPending: settingAdmin } = useAdminSetUserAdminMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
    onSettled: () => setLoading(false),
  });

  const invalidateUser = () => queryClient.invalidateQueries({ queryKey: ['AdminUserDetail', { userId }] });

  const revokeUserSession = async (sessionId: UserSessionId) => {
    const res = await revokeSession({ userId, sessionId });
    match(res.adminRevokeUserSession)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Session révoquée', variant: 'info' });
        void invalidateUser();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const revokeAllUserSessions = async () => {
    const res = await revokeAllSessions({ userId });
    match(res.adminRevokeAllUserSessions)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Toutes les sessions ont été révoquées', variant: 'info' });
        void invalidateUser();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const isCurrentUser = currentUser?.id === userId;
  const isSuperAdmin = value?.authorities.includes(UserAuthorities.RoleSuperadmin) ?? false;
  const isAdmin = value?.authorities.includes(UserAuthorities.RoleAdmin) ?? false;
  const canManageTarget = !isSuperAdmin && (Boolean(currentUser?.isSuperAdmin) || !isAdmin);
  const canEditUser = !isCurrentUser && canManageTarget;
  const canToggleAdmin = Boolean(currentUser?.isSuperAdmin) && !isCurrentUser && !isSuperAdmin;
  const readOnlyMessage = match({ canEditUser, isCurrentUser, isSuperAdmin })
    .with({ canEditUser: true }, () => undefined)
    .with({ isCurrentUser: true }, () => undefined)
    .with({ isSuperAdmin: true }, () => 'Un super-admin ne peut pas être modifié.')
    .otherwise(() => 'Vous ne pouvez pas modifier un autre admin.');
  const displayName = [firstname, lastname].filter(Boolean).join(' ') || 'Utilisateur';
  const pushDeviceCount = value?.pushDevices.length ?? 0;
  const roleChip = match({ isSuperAdmin, isAdmin })
    .with({ isSuperAdmin: true }, () => <Badge variant="warning">Super-admin</Badge>)
    .with({ isAdmin: true }, () => <Badge variant="primary">Admin</Badge>)
    .otherwise(() => null);

  useEffect(() => {
    if (value) {
      setEmail(value.email);
      setFirstname(value.firstName);
      setLastname(value.lastName);
      setBirthday(value?.birthday ? DateTime.fromISO(value.birthday) : null);
      setEnabled(value.isEnabled);
      setPictureUrl(value.pictureUrl || '');
    }
  }, [value]);

  const setUserEnabled = async (isEnabled: boolean) => {
    setLoading(true);
    setEnabled(isEnabled);
    const res = await updateUser({ userId, input: { isEnabled } });
    match(res.adminUpdateUserProfile)
      .with({ __typename: 'VoidOutput' }, () => {
        void invalidateUser();
        addToast({ message: isEnabled ? 'Utilisateur activé' : 'Utilisateur désactivé', variant: 'success' });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const disableUser = () => setUserEnabled(false);
  const enableUser = () => setUserEnabled(true);

  const setUserAdmin = async (nextIsAdmin: boolean) => {
    setLoading(true);
    const res = await setUserAdminStatus({ userId, isAdmin: nextIsAdmin });
    match(res.adminSetUserAdmin)
      .with({ __typename: 'VoidOutput' }, () => {
        void invalidateUser();
        void queryClient.invalidateQueries({ queryKey: ['AdminUsersStats'] });
        addToast({
          message: nextIsAdmin ? 'Utilisateur nommé admin' : 'Accès admin retiré',
          variant: 'success',
        });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const updateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await updateUser({
      userId,
      input: {
        firstname,
        lastname,
        birthday: birthday === null ? undefined : birthday.toISODate() || undefined,
        email,
      },
    });
    match(res.adminUpdateUserProfile)
      .with({ __typename: 'VoidOutput' }, () => {
        void invalidateUser();
        addToast({ message: 'Profil mis à jour', variant: 'success' });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <Loader loading={loadingUser}>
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
              pictureUrl={pictureUrl}
              accounts={[]}
              onPictureUpdated={url => {
                setPictureUrl(url || '');
                void invalidateUser();
              }}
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
            <Avatar src={pictureUrl} className="size-22 text-3xl">
              {(firstname || displayName).substring(0, 1).toUpperCase()}
            </Avatar>
          )
        }
        chips={
          <>
            <Badge variant={enabled ? 'success' : 'neutral'}>{enabled ? 'Actif' : 'Désactivé'}</Badge>
            {roleChip}
            {pushDeviceCount > 0 ? (
              <Badge variant="outline">
                <BellRing /> Push activé
              </Badge>
            ) : null}
          </>
        }
        meta={
          <>
            {email}
            {value?.createdAt
              ? ` · Inscrit le ${DateTime.fromISO(value.createdAt).toLocaleString(DateTime.DATETIME_MED)}`
              : ''}
          </>
        }
        actions={
          isCurrentUser ? undefined : (
            <>
              <ConfirmButton
                confirmTitle={enabled ? "Désactiver l'utilisateur" : "Activer l'utilisateur"}
                confirmText={
                  enabled
                    ? 'Êtes-vous sûr de vouloir désactiver cet utilisateur ?'
                    : 'Êtes-vous sûr de vouloir activer cet utilisateur ?'
                }
                onClick={() => (enabled ? disableUser() : enableUser())}
                disabled={loading || !canEditUser}
                size="sm"
                variant={enabled ? 'destructive-outline' : 'outline'}
                destructive={enabled}
              >
                {enabled ? 'Désactiver' : 'Activer'}
              </ConfirmButton>
              <Button
                variant="outline"
                size="sm"
                disabled={loading || !canEditUser}
                onClick={() => setUpdatePasswordModalOpen(true)}
              >
                Changer le mot de passe
              </Button>
              <Button asChild variant="outline" size="sm" disabled={loading || !canEditUser}>
                <Link to="/admin/users/merge" search={{ targetId: userId }} disabled={loading || !canEditUser}>
                  <Merge /> Fusionner
                </Link>
              </Button>
            </>
          )
        }
      />

      {queryRejection && (
        <Alert severity="error" className="mb-4">
          {rejectionMessage(queryRejection)}
        </Alert>
      )}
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
          <AdminSection
            footer={
              canToggleAdmin ? (
                <AdminAccessToggle
                  isAdmin={isAdmin}
                  disabled={loading || settingAdmin}
                  onConfirm={nextIsAdmin => void setUserAdmin(nextIsAdmin)}
                />
              ) : undefined
            }
          >
            <form onSubmit={updateProfile} className="grid gap-5 md:grid-cols-2 md:gap-6">
              <TextField
                autoComplete="off"
                label="Prénom"
                disabled={loading || !canEditUser}
                value={firstname}
                maxLength={50}
                placeholder="John"
                required
                helperText={<CharsRemaining max={50} value={firstname} />}
                onChange={e => setFirstname(e.target.value)}
              />
              <TextField
                autoComplete="off"
                label="Nom"
                disabled={loading || !canEditUser}
                value={lastname}
                maxLength={50}
                placeholder="Doe"
                required
                helperText={<CharsRemaining max={50} value={lastname} />}
                onChange={e => setLastname(e.target.value)}
              />
              <TextField
                label="Email"
                type="email"
                autoComplete="off"
                disabled={loading || !canEditUser}
                value={email}
                placeholder="john@doe.fr"
                required
                onChange={e => setEmail(e.target.value)}
              />
              <WishlistDatePicker
                label="Date de naissance"
                value={birthday}
                disabled={loading || !canEditUser}
                onChange={date => setBirthday(date)}
                disableFuture
              />
              <TextField
                label="Comment le site a été connu"
                value={formatSignupSource(value?.signupSource, value?.signupSourceDetail)}
                className="md:col-span-2"
                disabled
              />

              {canEditUser && (
                <Button type="submit" loading={loading} className="md:col-span-2 md:justify-self-start">
                  <Save /> Mettre à jour
                </Button>
              )}
            </form>
          </AdminSection>
        )}

        {tab === AdminUserTab.accounts && <AdminListUserAccounts accounts={value?.accounts ?? []} />}

        {tab === AdminUserTab.sessions && (
          <div className="flex flex-col gap-4">
            {(value?.sessions.length ?? 0) > 0 && canEditUser && (
              <div className="flex justify-end">
                <ConfirmButton
                  confirmTitle="Révoquer toutes les sessions"
                  confirmText="L'utilisateur devra se reconnecter sur tous ses appareils."
                  onClick={() => void revokeAllUserSessions()}
                  loading={revokingAllSessions}
                  disabled={loading || revokingSession || revokingAllSessions}
                  size="sm"
                  variant="destructive-outline"
                  destructive
                >
                  Révoquer toutes
                </ConfirmButton>
              </div>
            )}
            <AdminListUserSessions
              sessions={value?.sessions ?? []}
              disabled={!canEditUser || loading || revokingSession || revokingAllSessions}
              onRevoke={sessionId => void revokeUserSession(sessionId)}
            />
          </div>
        )}

        {tab === AdminUserTab.notifications && (
          <AdminUserNotifications
            pushDevices={value?.pushDevices ?? []}
            preferences={value?.notificationPreferences ?? []}
          />
        )}

        {tab === AdminUserTab.events && (
          <AdminListEvents
            userId={userId}
            currentPage={eventPage}
            search={eventSearch}
            changeCurrentPage={changeEventPage}
            changeSearch={changeEventSearch}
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
    </Loader>
  );
};

type AdminAccessToggleProps = {
  isAdmin: boolean;
  disabled: boolean;
  onConfirm: (nextIsAdmin: boolean) => void;
};

const AdminAccessToggle = ({ isAdmin, disabled, onConfirm }: AdminAccessToggleProps) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const nextIsAdmin = !isAdmin;

  return (
    <>
      <div className="flex items-center gap-3 bg-muted/60 p-4 md:gap-4 md:px-6">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-5',
            isAdmin ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground',
          )}
        >
          <ShieldCheck />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-sm">Accès administration</p>
          <p className="mt-0.5 text-muted-foreground text-xs">
            {isAdmin
              ? 'Peut gérer les utilisateurs, les évènements et les listes.'
              : "Donne accès à l'espace d'administration."}
          </p>
        </div>
        <Switch
          checked={isAdmin}
          disabled={disabled}
          aria-label="Accès administration"
          onCheckedChange={() => setConfirmOpen(true)}
        />
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title={nextIsAdmin ? 'Nommer admin' : "Retirer l'accès admin"}
        text={
          nextIsAdmin
            ? "Cet utilisateur pourra accéder à l'espace d'administration."
            : "Cet utilisateur n'aura plus accès à l'espace d'administration. Ses sessions seront révoquées."
        }
        confirmLabel={nextIsAdmin ? 'Nommer admin' : 'Retirer'}
        destructive={!nextIsAdmin}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onConfirm(nextIsAdmin);
        }}
      />
    </>
  );
};
