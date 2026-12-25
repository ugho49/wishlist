import type { EventId } from '@wishlist/common';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Gift, Info, List, Trash2, UsersRound } from 'lucide-react';
import { DateTime } from 'luxon';

import {
  AttendeeRole,
  EventKind,
  isRejection,
  rejectionMessage,
  useAdminDeleteEventMutation,
  useAdminEventGetEventQuery,
  useAdminEventListEventsQuery,
} from '../../../gql';
import { useSettle } from '../../../hooks';
import { AdminPageHeader } from '../../admin/AdminPageHeader';
import { AdminTabs } from '../../admin/AdminTabs';
import { ConfirmButton } from '../../common/ConfirmButton';
import { Loader } from '../../common/Loader';
import { AdminSecretSantaTab } from '../../secret-santa/admin/AdminSecretSantaTab';
import { Alert } from '../../ui/alert';
import { AdminListWishlistsForEvent } from '../../wishlist/admin/AdminListWishlistsForEvent';
import { attendeeName } from '../attendee-name';
import { EventIcon } from '../EventIcon';
import { AdminEventInformations } from './AdminEventInformations';
import { AdminListAttendees } from './AdminListAttendees';
import { AdminEventTab } from './admin-event-tab';

const eventTabs = [
  { value: AdminEventTab.info, label: 'Infos', icon: <Info /> },
  { value: AdminEventTab.secretSanta, label: 'Secret Santa', icon: <Gift /> },
  { value: AdminEventTab.attendees, label: 'Participants', icon: <UsersRound /> },
  { value: AdminEventTab.wishlists, label: 'Listes', icon: <List /> },
];

type AdminEventPageProps = {
  eventId: EventId;
};

export const AdminEventPage = ({ eventId }: AdminEventPageProps) => {
  const queryClient = useQueryClient();
  const settle = useSettle();
  const { tab } = useSearch({ from: '/_authenticated/_with-layout/admin/events/$eventId' });
  const navigate = useNavigate({ from: '/admin/events/$eventId' });

  const { data, isLoading } = useAdminEventGetEventQuery({ id: eventId }, { select: d => d.adminEvent });
  const event = data?.__typename === 'Event' ? data : undefined;
  const rejection = data && isRejection(data) ? data : undefined;

  const { mutateAsync: deleteEventMutation } = useAdminDeleteEventMutation();

  // Made without an event, a Secret Santa has only this hidden one: it is managed, and deleted, in its own tab
  const isStandaloneSecretSanta = event?.kind === EventKind.SecretSanta;

  const backToList = () => {
    void queryClient.invalidateQueries({ queryKey: [useAdminEventListEventsQuery.rootKey] });
    void navigate({ to: '/admin/events', search: { kind: event?.kind }, replace: true });
  };

  const deleteEvent = async () => {
    const deleted = await settle(deleteEventMutation({ id: eventId }), { success: 'Évènement supprimé avec succès' });
    if (deleted) backToList();
  };

  const eventTitle = event?.title ?? 'Évènement';
  const creator = event?.attendees.find(attendee => attendee.role === AttendeeRole.Creator);

  return (
    <Loader loading={isLoading}>
      <AdminPageHeader
        title={eventTitle}
        breadcrumbs={[
          { label: 'Admin', to: '/admin' },
          { label: 'Évènements', to: '/admin/events' },
          { label: eventTitle },
        ]}
        avatar={<EventIcon icon={event?.icon ?? undefined} size="large" />}
        meta={[
          event && DateTime.fromISO(event.eventDate).toLocaleString(DateTime.DATE_FULL),
          creator && `créé par ${attendeeName(creator)}`,
          event && `le ${DateTime.fromISO(event.createdAt).toLocaleString(DateTime.DATETIME_MED)}`,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          event &&
          !isStandaloneSecretSanta && (
            <ConfirmButton
              confirmTitle="Supprimer l'évènement"
              confirmText="Êtes-vous sûr de vouloir supprimer l'évènement ? S'il contient encore des listes, retirez-les d'abord."
              variant="destructive-outline"
              size="sm"
              destructive
              onClick={() => deleteEvent()}
            >
              <Trash2 /> Supprimer
            </ConfirmButton>
          )
        }
      />

      {rejection && (
        <Alert severity="error" className="mb-4">
          {rejectionMessage(rejection)}
        </Alert>
      )}

      {event && (
        <AdminTabs
          value={tab}
          tabs={eventTabs}
          onChange={newTab => void navigate({ search: { tab: newTab }, replace: true })}
        >
          {tab === AdminEventTab.info && <AdminEventInformations event={event} />}
          {tab === AdminEventTab.secretSanta && (
            <AdminSecretSantaTab eventId={eventId} onRemoved={isStandaloneSecretSanta ? backToList : undefined} />
          )}
          {tab === AdminEventTab.attendees && (
            <AdminListAttendees eventId={eventId} attendees={event.attendees} readOnly={isStandaloneSecretSanta} />
          )}
          {tab === AdminEventTab.wishlists && <AdminListWishlistsForEvent wishlists={event.wishlists} />}
        </AdminTabs>
      )}
    </Loader>
  );
};
