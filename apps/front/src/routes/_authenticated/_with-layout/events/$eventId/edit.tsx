import type { EventId } from '@wishlist/common';
import type { PageBreadcrumb } from '@wishlist/front-components/common/PageBreadcrumbs';
import type { RootState } from '../../../../../core/store';

import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Loader } from '@wishlist/front-components/common/Loader';
import { Title } from '@wishlist/front-components/common/Title';
import { EditEventAttendees } from '@wishlist/front-components/event/EditEventAttendees';
import { EditEventInformations } from '@wishlist/front-components/event/EditEventInformations';
import { EditSecretSanta } from '@wishlist/front-components/event/EditSecretSanta';
import { EventNotFound } from '@wishlist/front-components/event/EventNotFound';
import { canEditEvent } from '@wishlist/front-components/event/event-permissions';
import { SEO } from '@wishlist/front-components/SEO';
import { Alert } from '@wishlist/front-components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@wishlist/front-components/ui/tabs';
import { Info, TreePine, UsersRound } from 'lucide-react';
import { useSelector } from 'react-redux';
import z from 'zod';

import { isRejection, rejectionMessage, useEventPageGetEventQuery } from '../../../../../gql';

export enum TabValues {
  informations = 'informations',
  attendees = 'attendees',
  secretSanta = 'secret_santa',
}

export const Route = createFileRoute('/_authenticated/_with-layout/events/$eventId/edit')({
  validateSearch: z.object({
    tab: z.enum(TabValues).optional().catch(TabValues.informations).default(TabValues.informations),
  }),
  params: {
    parse: params => ({ eventId: params.eventId as EventId }),
  },
  component: RouteComponent,
});

const tabs = [
  {
    value: TabValues.informations,
    label: 'Informations',
    icon: <Info aria-hidden />,
  },
  {
    value: TabValues.attendees,
    label: 'Participants',
    icon: <UsersRound aria-hidden />,
  },
  {
    value: TabValues.secretSanta,
    label: 'Secret Santa',
    icon: <TreePine aria-hidden />,
  },
];

const mapCurrentUserId = (state: RootState) => state.auth.user?.id;

function RouteComponent() {
  const { eventId } = Route.useParams();
  const { tab } = Route.useSearch();
  const currentUserId = useSelector(mapCurrentUserId);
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

  const handleTabChange = (newValue: TabValues) => {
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
            onValueChange={newValue => handleTabChange(newValue as TabValues)}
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
            <TabsContent value={TabValues.informations}>
              <EditEventInformations event={event} />
            </TabsContent>
            <TabsContent value={TabValues.attendees}>
              <EditEventAttendees eventId={event.id} attendees={event.attendees} />
            </TabsContent>
            <TabsContent value={TabValues.secretSanta}>
              <EditSecretSanta event={event} />
            </TabsContent>
          </Tabs>
        )}
      </Loader>
    </>
  );
}
