import type { UserId } from '@wishlist/common';
import type { DataTableColumn } from '../../ui/data-table';
import type { AdminUserSession } from './admin-user.types';

import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo } from 'react';

import {
  useAdminRevokeAllUserSessionsMutation,
  useAdminRevokeUserSessionMutation,
  useAdminUserDetailQuery,
} from '../../../gql';
import { useSettle } from '../../../hooks';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { ConfirmButton } from '../../common/ConfirmButton';
import { Button } from '../../ui/button';
import { DataTable } from '../../ui/data-table';
import { Tooltip } from '../../ui/tooltip';
import { SessionDeviceIcon } from '../SessionDeviceIcon';

type AdminListUserSessionsProps = {
  userId: UserId;
  sessions: AdminUserSession[];
  readOnly: boolean;
};

const DATE_COLUMN = 'whitespace-nowrap max-md:hidden';

const formatDateTime = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATETIME_MED);

const browserName = ({ device }: AdminUserSession) => [device.browser, device.browserVersion].filter(Boolean).join(' ');
const osName = ({ device }: AdminUserSession) => [device.os, device.osVersion].filter(Boolean).join(' ');

export const AdminListUserSessions = ({ userId, sessions, readOnly }: AdminListUserSessionsProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();

  // Returned to the mutations, which stay pending until the table shows the change
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: useAdminUserDetailQuery.getKey({ userId }) });

  const { mutateAsync: revoke, isPending: revoking } = useAdminRevokeUserSessionMutation({ onSuccess });
  const { mutateAsync: revokeAll, isPending: revokingAll } = useAdminRevokeAllUserSessionsMutation({ onSuccess });
  const disabled = readOnly || revoking || revokingAll;

  const latestFirst = useMemo(
    () => [...sessions].sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt)),
    [sessions],
  );

  const columns: DataTableColumn<AdminUserSession>[] = [
    {
      id: 'device',
      header: <span className="sr-only">Type</span>,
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
      header: <span className="sr-only">Actions</span>,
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
            onClick={() => void settle(revoke({ userId, sessionId: session.id }), { success: 'Session révoquée' })}
          >
            <Trash2 />
          </Button>
        </Tooltip>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {sessions.length > 0 && !readOnly && (
        <div className="flex justify-end">
          <ConfirmButton
            confirmTitle="Révoquer toutes les sessions"
            confirmText="L'utilisateur devra se reconnecter sur tous ses appareils."
            onClick={() => void settle(revokeAll({ userId }), { success: 'Toutes les sessions ont été révoquées' })}
            loading={revokingAll}
            disabled={disabled}
            size="sm"
            variant="destructive-outline"
            destructive
          >
            Révoquer toutes
          </ConfirmButton>
        </div>
      )}
      <DataTable
        columns={columns}
        rows={latestFirst}
        getRowKey={session => session.id}
        emptyText="Aucune session active"
      />
    </div>
  );
};
