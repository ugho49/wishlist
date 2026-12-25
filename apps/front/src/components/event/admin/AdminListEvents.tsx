import type { UserId } from '@wishlist/common';
import type { FormEvent } from 'react';
import type { DataTableColumn } from '../../ui/data-table';
import type { SegmentedOption } from '../../ui/toggle-group';
import type { AdminEventListItem } from './admin.types';

import { keepPreviousData } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { DateTime } from 'luxon';
import { useState } from 'react';

import {
  AttendeeRole,
  EventKind,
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
import { SegmentedControl } from '../../ui/toggle-group';
import { EventIcon } from '../EventIcon';

const creatorName = (event: AdminEventListItem) => {
  const creator = event.attendees.find(attendee => attendee.role === AttendeeRole.Creator)?.user;
  return creator ? `${creator.firstName} ${creator.lastName}` : 'Inconnu';
};

const formatDate = (event: AdminEventListItem) => DateTime.fromISO(event.eventDate).toLocaleString(DateTime.DATE_SHORT);

const columns: DataTableColumn<AdminEventListItem>[] = [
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

const KINDS: SegmentedOption<EventKind>[] = [
  { value: EventKind.Event, label: 'Évènements' },
  { value: EventKind.SecretSanta, label: 'Secret Santa' },
];

type AdminListEventsProps = {
  userId?: UserId;
  kind: EventKind;
  currentPage: number;
  search: string;
  changeCurrentPage: (page: number) => void;
  changeSearch: (search: string) => void;
  changeKind: (kind: EventKind) => void;
  fill?: boolean;
};

/** The events, or the Secret Santas made without one: these live in a hidden event. */
export const AdminListEvents = ({
  userId,
  kind,
  currentPage,
  search,
  changeCurrentPage,
  changeSearch,
  changeKind,
  fill = false,
}: AdminListEventsProps) => {
  const navigate = useNavigate();
  const [inputSearch, setInputSearch] = useState(search);
  const { data, isLoading: loading } = useAdminEventListEventsQuery(
    { filters: { page: currentPage, userId, kind, criteria: search || undefined } },
    { select: d => d.adminEvents, placeholderData: keepPreviousData },
  );
  const pagedEvents = data?.__typename === 'GetEventsPagedResponse' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const applySearch = (e: FormEvent) => {
    e.preventDefault();
    changeSearch(inputSearch);
  };

  return (
    <>
      <SegmentedControl
        aria-label="Type d'évènement"
        value={kind}
        options={KINDS}
        onChange={changeKind}
        className="mb-4 shrink-0 self-start max-md:flex max-md:w-full max-md:*:flex-1"
      />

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
          rows={pagedEvents?.data ?? []}
          getRowKey={event => event.id}
          onRowClick={event => navigate({ to: '/admin/events/$eventId', params: { eventId: event.id } })}
          loading={loading}
          emptyText={kind === EventKind.Event ? 'Aucun évènement' : 'Aucun Secret Santa'}
          pagination={pagedEvents && { ...pagedEvents.pagination, page: currentPage, onPageChange: changeCurrentPage }}
        />
      )}
    </>
  );
};
