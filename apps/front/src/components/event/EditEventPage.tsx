import type { EventId } from '@wishlist/common';
import type { PageBreadcrumb } from '../common/PageBreadcrumbs';

import { useNavigate, useSearch } from '@tanstack/react-router';
import { Info, TreePine, UsersRound } from 'lucide-react';

import { isRejection, rejectionMessage, useEventPageGetEventQuery } from '../../gql';
import { useCurrentUserId } from '../../hooks/useCurrentUserId';
import { Loader } from '../common/Loader';
import { Title } from '../common/Title';
import { SEO } from '../SEO';
import { Alert } from '../ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { EditEventAttendees } from './EditEventAttendees';
import { EditEventInformations } from './EditEventInformations';
import { EditSecretSanta } from './EditSecretSanta';
import { EventNotFound } from './EventNotFound';
import { EditEventTab } from './edit-event-tab';
import { canEditEvent } from './event-permissions';

const tabs = [
  {
    value: EditEventTab.informations,
    label: 'Informations',
    icon: <Info aria-hidden />,
  },
  {
    value: EditEventTab.attendees,
    label: 'Participants',
    icon: <UsersRound aria-hidden />,
  },
  {
    value: EditEventTab.secretSanta,
    label: 'Secret Santa',
    icon: <TreePine aria-hidden />,
  },
];

type EditEventPageProps = {
  eventId: EventId;
};

export const EditEventPage = ({ eventId }: EditEventPageProps) => {
  const { tab } = useSearch({ from: '/_authenticated/_with-layout/events/$eventId/edit' });
  const currentUserId = useCurrentUserId();
  const { data, isLoading: loading } = useEventPageGetEventQuery({ eventId }, { select: d => d.event });
  const event = data?.__typename === 'Event' ? data : undefined;
  const queryRejection = data && isRejection(data) && data.__typename !== 'NotFoundRejection' ? data : undefined;
  const currentUserCanEdit = canEditEvent(event?.attendees ?? [], currentUserId);
  const navigate = useNavigate({ from: '/events/$eventId/edit' });

  const breadcrumbs: PageBreadcrumb[] = [{ label: 'Évènements', to: '/events' }];
  if (event) {
    breadcrumbs.push({ label: event.title, to: '/events/$eventId', params: { eventId: event.id } });
  }
  breadcrumbs.push({ label: 'Modifier' });

  const handleTabChange = (newValue: EditEventTab) => {
    void navigate({ search: { tab: newValue }, replace: true });
  };

  return (
    <>
      <SEO
        title={`Modifier l'évènement ${event?.title || ''}`}
        description={`Modifier l'événement ${event?.title || ''}.`}
        canonical={`/events/${eventId}/edit`}
      />
      <Title breadcrumbs={breadcrumbs}>Modifier l'évènement</Title>
      <Loader loading={loading}>
        {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}
        {!queryRejection && (!event || !currentUserCanEdit) && <EventNotFound />}
        {event && currentUserCanEdit && (
          <Tabs
            value={tab}
            onValueChange={newValue => handleTabChange(newValue as EditEventTab)}
            className="mx-auto max-w-3xl"
          >
            <TabsList className="mb-5">
              {tabs.map(tabItem => (
                <TabsTrigger
                  key={tabItem.value}
                  value={tabItem.value}
                  className="flex-1 max-sm:px-2 max-sm:[&_svg]:hidden"
                >
                  {tabItem.icon}
                  {tabItem.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={EditEventTab.informations}>
              <EditEventInformations event={event} />
            </TabsContent>
            <TabsContent value={EditEventTab.attendees}>
              <EditEventAttendees eventId={event.id} attendees={event.attendees} />
            </TabsContent>
            <TabsContent value={EditEventTab.secretSanta}>
              <EditSecretSanta event={event} />
            </TabsContent>
          </Tabs>
        )}
      </Loader>
    </>
  );
};
