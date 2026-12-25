import type { AttendeeId, EventId } from '@wishlist/common';
import type { DataTableColumn } from '../../ui/data-table';
import type { AdminEventAttendee } from './admin.types';

import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';

import {
  AttendeeRole,
  useAdminDeleteEventAttendeeMutation,
  useAdminEventGetEventQuery,
  useAdminUpdateEventAttendeeRoleMutation,
  useGetSecretSantaForEventQuery,
} from '../../../gql';
import { useSettle } from '../../../hooks';
import { AdminBoolean } from '../../admin/AdminBoolean';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { ConfirmIconButton } from '../../common/ConfirmIconButton';
import { RouterLink } from '../../common/RouterLink';
import { Avatar } from '../../ui/avatar';
import { DataTable } from '../../ui/data-table';
import { AttendeeRoleChip } from '../AttendeeRoleChip';
import { getAttendeeRoleLabel } from '../attendee-role';

type AdminListAttendeesProps = {
  eventId: EventId;
  attendees: AdminEventAttendee[];
  /** For a Secret Santa made without an event: who takes part is managed with it. */
  readOnly?: boolean;
};

const attendeeName = ({ user }: AdminEventAttendee) => (user ? `${user.firstName} ${user.lastName}` : '-');
const attendeeEmail = ({ user, pendingEmail }: AdminEventAttendee) => (user ? user.email : pendingEmail);

export const AdminListAttendees = ({ eventId, attendees, readOnly = false }: AdminListAttendeesProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();

  // Returned to the mutations, which stay pending until the table shows the change
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: useAdminEventGetEventQuery.getKey({ id: eventId }) });

  const { mutateAsync: deleteMutation, isPending: deleting } = useAdminDeleteEventAttendeeMutation({ onSuccess });
  const { mutateAsync: updateRoleMutation, isPending: updatingRole } = useAdminUpdateEventAttendeeRoleMutation({
    onSuccess,
  });
  const loading = deleting || updatingRole;

  const deleteAttendee = async (attendeeId: AttendeeId) => {
    const deleted = await settle(deleteMutation({ eventId, attendeeId }), {
      success: 'Participant supprimé avec succès',
    });
    if (!deleted) return;

    void queryClient.invalidateQueries({ queryKey: useGetSecretSantaForEventQuery.getKey({ eventId }) });
  };

  const updateAttendeeRole = (attendeeId: AttendeeId, role: AttendeeRole) =>
    settle(updateRoleMutation({ eventId, attendeeId, role }), { success: 'Rôle mis à jour' });

  const columns: DataTableColumn<AdminEventAttendee>[] = [
    {
      id: 'picture_url',
      header: <span className="sr-only">Photo</span>,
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
          editable={!readOnly && attendee.role !== AttendeeRole.Creator}
          disabled={loading}
          onRoleChange={role => void updateAttendeeRole(attendee.id, role)}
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
  ];

  const actionColumns: DataTableColumn<AdminEventAttendee>[] = [
    {
      id: 'id',
      header: <span className="max-md:sr-only">Actions</span>,
      align: 'center',
      className: 'w-14 max-md:px-1',
      cell: attendee => (
        <ConfirmIconButton
          confirmTitle="Supprimer le participant"
          aria-label={`Supprimer ${attendeeEmail(attendee)}`}
          confirmText="Êtes-vous sûr de vouloir supprimer ce participant ? Les souhaits déjà ajoutés à ses listes ne sont pas perdus."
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
    <DataTable
      columns={readOnly ? columns : [...columns, ...actionColumns]}
      rows={attendees}
      getRowKey={attendee => attendee.id}
      emptyText="Aucun participant"
    />
  );
};
