import type { AttendeeId } from '@wishlist/common';
import type { DataTableColumn } from '../../ui/data-table';
import type { AdminEventAttendee } from './admin.types';

import { Trash2 } from 'lucide-react';

import { AttendeeRole } from '../../../gql';
import { AdminBoolean } from '../../admin/AdminBoolean';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { ConfirmIconButton } from '../../common/ConfirmIconButton';
import { RouterLink } from '../../common/RouterLink';
import { Avatar } from '../../ui/avatar';
import { DataTable } from '../../ui/data-table';
import { AttendeeRoleChip } from '../AttendeeRoleChip';
import { getAttendeeRoleLabel } from '../attendee-role';

type AdminListAttendeesProps = {
  attendees: AdminEventAttendee[];
  deleteAttendee: (attendeeId: AttendeeId) => void;
  updateAttendeeRole: (attendeeId: AttendeeId, role: AttendeeRole) => void;
  loading?: boolean;
};

const attendeeName = ({ user }: AdminEventAttendee) => (user ? `${user.firstName} ${user.lastName}` : '-');
const attendeeEmail = ({ user, pendingEmail }: AdminEventAttendee) => (user ? user.email : pendingEmail);

export const AdminListAttendees = ({
  attendees,
  deleteAttendee,
  updateAttendeeRole,
  loading = false,
}: AdminListAttendeesProps) => {
  const columns: DataTableColumn<AdminEventAttendee>[] = [
    {
      id: 'picture_url',
      header: '',
      className: 'w-12 pr-0 max-sm:hidden',
      cell: attendee => <Avatar src={attendee.user?.pictureUrl} className="size-8 align-middle" />,
    },
    {
      id: 'name',
      header: 'Nom',
      className: ADMIN_MAIN_COLUMN,
      sortValue: attendeeName,
      cell: attendee => (
        <AdminMainCell details={attendeeEmail(attendee)}>
          {attendee.user ? (
            <RouterLink to="/admin/users/$userId" params={{ userId: attendee.user.id }}>
              {attendeeName(attendee)}
            </RouterLink>
          ) : (
            '-'
          )}
        </AdminMainCell>
      ),
    },
    {
      id: 'email',
      header: 'Email',
      className: 'max-md:hidden',
      sortValue: attendeeEmail,
      cell: attendeeEmail,
    },
    {
      id: 'role',
      header: 'Rôle',
      sortValue: attendee => getAttendeeRoleLabel(attendee.role),
      cell: attendee => (
        <AttendeeRoleChip
          role={attendee.role}
          editable={attendee.role !== AttendeeRole.Creator}
          disabled={loading}
          onRoleChange={role => updateAttendeeRole(attendee.id, role)}
        />
      ),
    },
    {
      id: 'pending',
      header: 'Invitation',
      align: 'center',
      className: 'max-md:hidden',
      sortValue: attendee => Number(Boolean(attendee.pendingEmail)),
      cell: attendee => <AdminBoolean value={Boolean(attendee.pendingEmail)} />,
    },
    {
      id: 'id',
      header: <span className="max-md:sr-only">Actions</span>,
      align: 'center',
      className: 'w-14 max-md:px-1',
      cell: attendee => (
        <ConfirmIconButton
          confirmTitle="Supprimer le participant"
          confirmText="Êtes-vous sûr de vouloir supprimer ce participant ?"
          onClick={() => deleteAttendee(attendee.id)}
          disabled={attendee.role === AttendeeRole.Creator || loading}
          size="icon-sm"
          variant="destructive-ghost"
          destructive
        >
          <Trash2 />
        </ConfirmIconButton>
      ),
    },
  ];

  return (
    <DataTable columns={columns} rows={attendees} getRowKey={attendee => attendee.id} emptyText="Aucun participant" />
  );
};
