import type { AdminUserDetailQuery } from '../../../gql';
import type { DataTableColumn } from '../../ui/data-table';

import { DateTime } from 'luxon';
import { useMemo } from 'react';

import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { Avatar } from '../../ui/avatar';
import { DataTable } from '../../ui/data-table';
import { UserAccountProviderChip } from './UserAccountProviderChip';
import { getAccountProviderLabel } from './user-account-provider';

type AdminUserAccount = Extract<AdminUserDetailQuery['adminUser'], { __typename: 'UserFull' }>['accounts'][number];

type AdminListUserAccountsProps = {
  accounts: AdminUserAccount[];
};

const formatDateTime = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATETIME_MED);

const columns: DataTableColumn<AdminUserAccount>[] = [
  {
    id: 'pictureUrl',
    header: <span className="sr-only">Photo</span>,
    className: 'w-13 pr-0 max-md:hidden',
    cell: account => (account.pictureUrl ? <Avatar src={account.pictureUrl} className="size-8 align-middle" /> : null),
  },
  {
    id: 'email',
    header: 'Email',
    className: ADMIN_MAIN_COLUMN,
    sortValue: account => account.email,
    cell: account => (
      <AdminMainCell details={`Ajouté le ${formatDateTime(account.createdAt)}`}>{account.email}</AdminMainCell>
    ),
  },
  {
    id: 'provider',
    header: 'Fournisseur',
    sortValue: account => getAccountProviderLabel(account.provider),
    cell: account => <UserAccountProviderChip provider={account.provider} />,
  },
  {
    id: 'createdAt',
    header: 'Ajouté le',
    className: 'whitespace-nowrap max-md:hidden',
    sortValue: account => new Date(account.createdAt),
    cell: account => formatDateTime(account.createdAt),
  },
];

export const AdminListUserAccounts = ({ accounts }: AdminListUserAccountsProps) => {
  const latestFirst = useMemo(
    () => [...accounts].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [accounts],
  );

  return <DataTable columns={columns} rows={latestFirst} getRowKey={account => account.id} emptyText="Aucun compte" />;
};
