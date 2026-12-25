import type { DataTableColumn } from '../../ui/data-table';
import type { AdminWishlistEvent } from '../wishlist.types';

import { DateTime } from 'luxon';

import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { RouterLink } from '../../common/RouterLink';
import { EventIcon } from '../../event/EventIcon';
import { DataTable } from '../../ui/data-table';

const columns: DataTableColumn<AdminWishlistEvent>[] = [
  {
    id: 'icon',
    header: <span className="sr-only">Emoji</span>,
    className: 'w-10 pr-0',
    cell: event => (
      <span className="flex w-6 justify-center">
        <EventIcon icon={event.icon ?? undefined} size="small" />
      </span>
    ),
  },
  {
    id: 'title',
    header: 'Titre',
    className: ADMIN_MAIN_COLUMN,
    sortValue: event => event.title,
    cell: event => (
      <AdminMainCell>
        <RouterLink to="/admin/events/$eventId" params={{ eventId: event.id }}>
          {event.title}
        </RouterLink>
      </AdminMainCell>
    ),
  },
  {
    id: 'eventDate',
    header: 'Date',
    className: 'whitespace-nowrap',
    sortValue: event => new Date(event.eventDate),
    cell: event => DateTime.fromISO(event.eventDate).toLocaleString(DateTime.DATE_MED),
  },
];

type AdminListEventsForWishlistProps = {
  events: AdminWishlistEvent[];
};

export const AdminListEventsForWishlist = ({ events }: AdminListEventsForWishlistProps) => (
  <DataTable columns={columns} rows={events} getRowKey={event => event.id} emptyText="Aucun évènement" />
);
