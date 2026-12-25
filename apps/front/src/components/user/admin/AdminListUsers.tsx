import type { FormEvent } from 'react';
import type { AdminUsersListQuery } from '../../../gql';
import type { DataTableColumn } from '../../ui/data-table';

import { keepPreviousData } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { BellRing, MailWarning, Merge } from 'lucide-react';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { match } from 'ts-pattern';

import { OPTIONAL_QUERY } from '../../../core/query-client';
import { isRejection, rejectionMessage, useAdminUsersListQuery, useAdminUsersStatsQuery } from '../../../gql';
import { AdminListPage } from '../../admin/AdminListPage';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { AdminPageHeader } from '../../admin/AdminPageHeader';
import { AdminSearchForm } from '../../admin/AdminSearchForm';
import { Alert } from '../../ui/alert';
import { Avatar } from '../../ui/avatar';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { DataTable } from '../../ui/data-table';
import { Tooltip } from '../../ui/tooltip';
import { emailVerificationOf, VERIFIED_AT_SIGN_UP_HINT } from './email-verification';

type AdminUserRow = Extract<AdminUsersListQuery['adminUsers'], { __typename: 'AdminGetAllUsers' }>['data'][number];

const lastSessionUsedAt = (sessions: AdminUserRow['sessions']): Date | undefined => {
  let latest: Date | undefined;
  for (const session of sessions) {
    const date = new Date(session.lastUsedAt);
    if (!latest || date > latest) latest = date;
  }
  return latest;
};

const PushDevices = ({ count }: { count: number }) =>
  count > 0 ? (
    <Tooltip title={`Notifications push activées sur ${count} appareil${count > 1 ? 's' : ''}`}>
      <span className="inline-flex items-center gap-1 font-medium text-primary">
        <BellRing className="size-4" />
        {count}
      </span>
    </Tooltip>
  ) : (
    <Tooltip title="Notifications push non activées">
      <span className="text-muted-foreground">—</span>
    </Tooltip>
  );

const EmailVerification = ({ user }: { user: AdminUserRow }) =>
  match(emailVerificationOf(user))
    .with({ status: 'unverified' }, () => <Badge variant="warning">Non validé</Badge>)
    .with({ status: 'verified-at-sign-up' }, () => (
      <Tooltip title={VERIFIED_AT_SIGN_UP_HINT}>
        <span className="text-muted-foreground">Dès l'inscription</span>
      </Tooltip>
    ))
    .with({ status: 'verified' }, ({ date }) => date)
    .exhaustive();

const columns: DataTableColumn<AdminUserRow>[] = [
  {
    id: 'pictureUrl',
    header: <span className="sr-only">Photo</span>,
    className: 'w-12 pr-0',
    cell: user => (
      <Avatar src={user.pictureUrl} className="size-8 align-middle text-xs">
        {user.firstName.substring(0, 1).toUpperCase()}
      </Avatar>
    ),
  },
  {
    id: 'firstName',
    header: (
      <>
        <span className="md:hidden">Utilisateur</span>
        <span className="max-md:hidden">Prénom</span>
      </>
    ),
    className: ADMIN_MAIN_COLUMN,
    sortValue: user => user.firstName,
    cell: user => (
      <AdminMainCell details={user.email}>
        {user.firstName}
        <span className="md:hidden"> {user.lastName}</span>
        {user.emailVerifiedAt ? null : (
          <MailWarning
            role="img"
            aria-label="Email non validé"
            className="ml-1.5 inline size-4 align-text-bottom text-warning md:hidden"
          />
        )}
      </AdminMainCell>
    ),
  },
  {
    id: 'lastName',
    header: 'Nom',
    className: 'max-md:hidden',
    sortValue: user => user.lastName,
    cell: user => user.lastName,
  },
  {
    id: 'email',
    header: 'Email',
    className: 'max-md:hidden',
    sortValue: user => user.email,
    cell: user => user.email,
  },
  {
    id: 'emailVerifiedAt',
    header: 'Email validé',
    className: 'whitespace-nowrap max-md:hidden',
    sortValue: user => (user.emailVerifiedAt ? new Date(user.emailVerifiedAt) : undefined),
    cell: user => <EmailVerification user={user} />,
  },
  {
    id: 'isEnabled',
    header: 'Statut',
    cell: user => (
      <Badge variant={user.isEnabled ? 'success' : 'neutral'}>{user.isEnabled ? 'Actif' : 'Désactivé'}</Badge>
    ),
  },
  {
    id: 'pushDevices',
    header: 'Push',
    className: 'max-md:hidden',
    sortValue: user => user.pushDevices.length,
    cell: user => <PushDevices count={user.pushDevices.length} />,
  },
  {
    id: 'lastSeenAt',
    header: 'Dernière activité',
    className: 'whitespace-nowrap max-md:hidden',
    sortValue: user => lastSessionUsedAt(user.sessions),
    cell: user => {
      const date = lastSessionUsedAt(user.sessions);
      return date ? DateTime.fromJSDate(date).toLocaleString(DateTime.DATETIME_MED) : 'Jamais';
    },
  },
  {
    id: 'createdAt',
    header: 'Créé le',
    className: 'whitespace-nowrap max-md:hidden',
    sortValue: user => new Date(user.createdAt),
    cell: user => DateTime.fromISO(user.createdAt).toLocaleString(DateTime.DATETIME_MED),
  },
];

export const AdminListUsers = () => {
  const { page: currentPage, search } = useSearch({ from: '/_authenticated/_with-layout/admin/users/' });
  const [inputSearch, setInputSearch] = useState(search);
  const navigate = useNavigate();

  const { data, isLoading: loading } = useAdminUsersListQuery(
    { input: { page: currentPage, criteria: search } },
    { select: d => d.adminUsers, placeholderData: keepPreviousData },
  );
  const { data: statsData } = useAdminUsersStatsQuery({}, { ...OPTIONAL_QUERY, select: d => d.adminUsersStats });
  const value = data?.__typename === 'AdminGetAllUsers' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;
  const stats = statsData?.__typename === 'AdminUsersStats' ? statsData : undefined;

  const applySearch = (e: FormEvent) => {
    e.preventDefault();
    void navigate({
      to: '/admin/users',
      search: prev => ({ ...prev, page: 1, search: inputSearch }),
      replace: true,
    });
  };

  return (
    <AdminListPage
      header={
        <AdminPageHeader
          title="Utilisateurs"
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Utilisateurs' }]}
          count={stats?.totalCount}
          actions={
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/users/merge">
                <Merge /> Fusionner des comptes
              </Link>
            </Button>
          }
        />
      }
    >
      <AdminSearchForm
        label="Rechercher un utilisateur"
        placeholder="John Doe, john@doe.fr, john, etc..."
        value={inputSearch}
        onChange={setInputSearch}
        onSubmit={applySearch}
      />

      {queryRejection ? (
        <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>
      ) : (
        <DataTable
          fill
          columns={columns}
          rows={value?.data ?? []}
          getRowKey={user => user.id}
          onRowClick={user => navigate({ to: '/admin/users/$userId', params: { userId: user.id } })}
          loading={loading}
          emptyText="Aucun utilisateur"
          pagination={
            value && {
              ...value.pagination,
              page: currentPage,
              onPageChange: page =>
                void navigate({ to: '/admin/users', search: prev => ({ ...prev, page, search }), replace: true }),
            }
          }
        />
      )}
    </AdminListPage>
  );
};
