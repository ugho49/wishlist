import type { AdminUserDetailQuery } from '../../../gql';
import type { DataTableColumn } from '../../ui/data-table';

import { Trash2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo } from 'react';

import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { Button } from '../../ui/button';
import { DataTable } from '../../ui/data-table';
import { Tooltip } from '../../ui/tooltip';
import { SessionDeviceIcon } from '../SessionDeviceIcon';

type AdminUserSession = Extract<AdminUserDetailQuery['adminUser'], { __typename: 'UserFull' }>['sessions'][number];

type AdminListUserSessionsProps = {
  sessions: AdminUserSession[];
  onRevoke: (sessionId: AdminUserSession['id']) => void;
  disabled?: boolean;
};

const DATE_COLUMN = 'whitespace-nowrap max-md:hidden';

const formatDateTime = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATETIME_MED);

const browserName = ({ device }: AdminUserSession) => [device.browser, device.browserVersion].filter(Boolean).join(' ');
const osName = ({ device }: AdminUserSession) => [device.os, device.osVersion].filter(Boolean).join(' ');

export const AdminListUserSessions = ({ sessions, onRevoke, disabled }: AdminListUserSessionsProps) => {
  const latestFirst = useMemo(
    () => [...sessions].sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt)),
    [sessions],
  );

  const columns: DataTableColumn<AdminUserSession>[] = [
    {
      id: 'device',
      header: '',
      className: 'w-10 pr-0 text-muted-foreground [&_svg]:size-5',
      cell: session => <SessionDeviceIcon type={session.device.type} />,
    },
    {
      id: 'browser',
      header: 'Navigateur',
      className: ADMIN_MAIN_COLUMN,
      sortValue: browserName,
      cell: session => (
        <AdminMainCell details={`${osName(session)} · ${formatDateTime(session.lastUsedAt)}`}>
          {browserName(session)}
        </AdminMainCell>
      ),
    },
    { id: 'os', header: 'Système', className: 'max-md:hidden', sortValue: osName, cell: osName },
    {
      id: 'deviceLabel',
      header: 'Appareil',
      className: 'max-md:hidden',
      sortValue: session => session.device.label,
      cell: session => session.device.label,
    },
    {
      id: 'ip',
      header: 'IP',
      className: 'max-md:hidden',
      sortValue: session => session.ip,
      cell: session => session.ip || '—',
    },
    {
      id: 'lastUsedAt',
      header: 'Dernière activité',
      className: DATE_COLUMN,
      sortValue: session => new Date(session.lastUsedAt),
      cell: session => formatDateTime(session.lastUsedAt),
    },
    {
      id: 'createdAt',
      header: 'Connecté le',
      className: 'whitespace-nowrap max-xl:hidden',
      sortValue: session => new Date(session.createdAt),
      cell: session => formatDateTime(session.createdAt),
    },
    {
      id: 'expiresAt',
      header: 'Expire le',
      className: DATE_COLUMN,
      sortValue: session => new Date(session.expiresAt),
      cell: session => formatDateTime(session.expiresAt),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      className: 'w-14 pl-0',
      cell: session => (
        <Tooltip title="Révoquer">
          <Button
            variant="destructive-ghost"
            size="icon-sm"
            className="max-md:size-10"
            aria-label="Révoquer"
            disabled={disabled}
            onClick={() => onRevoke(session.id)}
          >
            <Trash2 />
          </Button>
        </Tooltip>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={latestFirst}
      getRowKey={session => session.id}
      emptyText="Aucune session active"
    />
  );
};
