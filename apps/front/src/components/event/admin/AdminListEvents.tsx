import type { UserId } from '@wishlist/common';
import type { FormEvent } from 'react';
import type { DataTableColumn } from '../../ui/data-table';
import type { AdminEventListItem } from './admin.types';

import { keepPreviousData } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { DateTime } from 'luxon';
import { useEffect, useState } from 'react';

import {
  AttendeeRole,
  isRejection,
  rejectionMessage,
  SecretSantaStatus,
  useAdminEventListEventsQuery,
} from '../../../gql';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { AdminSearchForm } from '../../admin/AdminSearchForm';
import { Alert } from '../../ui/alert';
import { Badge } from '../../ui/badge';
import { DataTable } from '../../ui/data-table';
import { EventIcon } from '../EventIcon';

const creatorName = (event: AdminEventListItem) => {
  const creator = event.attendees.find(attendee => attendee.role === AttendeeRole.Creator)?.user;
  return creator ? `${creator.firstName} ${creator.lastName}` : 'Inconnu';
};

const formatDate = (event: AdminEventListItem) => DateTime.fromISO(event.eventDate).toLocaleString(DateTime.DATE_SHORT);

const columns: DataTableColumn<AdminEventListItem>[] = [
  {
    id: 'icon',
    header: '',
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
    cell: event => <AdminMainCell details={creatorName(event)}>{event.title}</AdminMainCell>,
  },
  {
    id: 'eventDate',
    header: 'Date',
    className: 'whitespace-nowrap',
    sortValue: event => new Date(event.eventDate),
    cell: formatDate,
  },
  {
    id: 'creator',
    header: 'Créateur',
    className: 'max-md:hidden',
    sortValue: creatorName,
    cell: creatorName,
  },
  {
    id: 'nbWishlists',
    header: 'Listes',
    align: 'center',
    className: 'max-md:hidden',
    sortValue: event => event.wishlistIds.length,
    cell: event => event.wishlistIds.length,
  },
  {
    id: 'attendees',
    header: 'Participants',
    align: 'center',
    className: 'max-md:hidden',
    sortValue: event => event.attendees.length,
    cell: event => event.attendees.length,
  },
  {
    id: 'secretSanta',
    header: 'Secret Santa',
    align: 'center',
    className: 'max-md:hidden',
    cell: event => {
      if (!event.secretSanta) return '—';
      const isActive = event.secretSanta.status === SecretSantaStatus.Started;
      return <Badge variant={isActive ? 'success' : 'neutral'}>{isActive ? 'Actif' : 'Brouillon'}</Badge>;
    },
  },
  {
    id: 'createdAt',
    header: 'Créé le',
    className: 'whitespace-nowrap max-md:hidden',
    sortValue: event => new Date(event.createdAt),
    cell: event => DateTime.fromISO(event.createdAt).toLocaleString(DateTime.DATETIME_MED),
  },
];

type AdminListEventsProps = {
  userId?: UserId;
  currentPage: number;
  search: string;
  changeCurrentPage: (page: number) => void;
  changeSearch: (search: string) => void;
  fill?: boolean;
};

export const AdminListEvents = ({
  userId,
  currentPage,
  search,
  changeCurrentPage,
  changeSearch,
  fill = false,
}: AdminListEventsProps) => {
  const navigate = useNavigate();
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [inputSearch, setInputSearch] = useState(search);
  const { data, isLoading: loading } = useAdminEventListEventsQuery(
    { filters: { page: currentPage, userId, criteria: search || undefined } },
    { select: d => d.adminEvents, placeholderData: keepPreviousData },
  );
  const pagedEvents = data?.__typename === 'GetEventsPagedResponse' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const events = pagedEvents?.data ?? [];

  useEffect(() => {
    if (pagedEvents) {
      setTotalElements(pagedEvents.pagination.totalElements);
      setPageSize(pagedEvents.pagination.pageSize);
    }
  }, [pagedEvents]);

  const applySearch = (e: FormEvent) => {
    e.preventDefault();
    changeSearch(inputSearch);
  };

  return (
    <>
      <AdminSearchForm
        label="Rechercher un évènement"
        placeholder="Noël, anniversaire, etc..."
        value={inputSearch}
        onChange={setInputSearch}
        onSubmit={applySearch}
      />

      {queryRejection ? (
        <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>
      ) : (
        <DataTable
          fill={fill}
          columns={columns}
          rows={events}
          getRowKey={event => event.id}
          onRowClick={event => navigate({ to: '/admin/events/$eventId', params: { eventId: event.id } })}
          loading={loading}
          emptyText="Aucun évènement"
          pagination={{ page: currentPage, pageSize, totalElements, onPageChange: changeCurrentPage }}
        />
      )}
    </>
  );
};
