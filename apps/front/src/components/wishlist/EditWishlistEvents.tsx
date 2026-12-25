import type { EventId, WishlistId } from '@wishlist/common';
import type { WishlistEvent } from './wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { MAX_EVENTS_BY_LIST } from '@wishlist/common';
import { Trash2 } from 'lucide-react';
import { useMemo } from 'react';

import { OPTIONAL_QUERY } from '../../core/query-client';
import {
  EventKind,
  isRejection,
  rejectionMessage,
  useEventSelectAvailableEventsQuery,
  useLinkWishlistToEventMutation,
  useUnlinkWishlistFromEventMutation,
  useWishlistPageQuery,
} from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { Card } from '../common/Card';
import { ConfirmIconButton } from '../common/ConfirmIconButton';
import { QueryErrorAlert } from '../common/QueryErrorAlert';
import { Subtitle } from '../common/Subtitle';
import { SearchEventSelect } from '../event/SearchEventSelect';
import { Alert } from '../ui/alert';
import { WishlistEventSummary } from './WishlistEventSummary';

export type EditWishlistEventsProps = {
  wishlistId: WishlistId;
  events: WishlistEvent[];
  /** Without any event, a public list still has its link. */
  isPublic: boolean;
};

export const EditWishlistEvent = ({ wishlistId, events, isPublic }: EditWishlistEventsProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const availableEventsQuery = useEventSelectAvailableEventsQuery(
    { filters: { limit: 100, onlyFuture: true, kind: EventKind.Event } },
    { ...OPTIONAL_QUERY, select: d => d.events },
  );
  const { data: availableEventsData, isLoading: availableEventsLoading } = availableEventsQuery;
  const availableEvents =
    availableEventsData?.__typename === 'GetEventsPagedResponse' ? availableEventsData.data : undefined;
  const availableEventsRejection =
    availableEventsData && isRejection(availableEventsData) ? availableEventsData : undefined;

  const invalidateWishlist = () =>
    queryClient.invalidateQueries({ queryKey: useWishlistPageQuery.getKey({ wishlistId }) });

  const { mutateAsync: attachEventToWishlistMutation, isPending: attachEventToWishlistPending } =
    useLinkWishlistToEventMutation();

  const { mutateAsync: detachEventFromWishlistMutation, isPending: detachEventFromWishlistPending } =
    useUnlinkWishlistFromEventMutation();

  const attachEventToWishlist = async (eventId: EventId) => {
    const attached = await settle(attachEventToWishlistMutation({ id: wishlistId, eventId }), {
      success: 'La liaison entre cette liste et cet évènement à été ajoutée !',
    });
    if (attached) void invalidateWishlist();
  };

  const detachEventFromWishlist = async (eventId: EventId) => {
    const detached = await settle(detachEventFromWishlistMutation({ id: wishlistId, eventId }), {
      success: 'La liaison entre cette liste et cet évènement à été supprimée !',
    });
    if (detached) void invalidateWishlist();
  };

  const loading = useMemo(
    () => attachEventToWishlistPending || detachEventFromWishlistPending,
    [attachEventToWishlistPending, detachEventFromWishlistPending],
  );

  return (
    <Card>
      <Subtitle>Modifier les évènements associés</Subtitle>

      <QueryErrorAlert query={availableEventsQuery} className="mb-4" />
      {availableEventsRejection && (
        <Alert severity="error" className="mb-4">
          {rejectionMessage(availableEventsRejection)}
        </Alert>
      )}

      <SearchEventSelect
        label="Ajouter un nouvel évènement sur la liste ?"
        loading={availableEventsLoading}
        error={events.length === MAX_EVENTS_BY_LIST}
        options={availableEvents ?? []}
        disabled={loading || events.length === MAX_EVENTS_BY_LIST}
        onChange={value => attachEventToWishlist(value.id)}
        excludedEventIds={events.map(e => e.id)}
      />

      <ul className="mt-5 divide-y border-t">
        {events.map(event => (
          <li key={event.id} className="fade-in-0 flex animate-in items-center gap-3 py-2.5">
            <WishlistEventSummary
              event={event}
              action={
                <ConfirmIconButton
                  confirmTitle="Séparer cette liste et cet évènement ?"
                  confirmText={
                    <>
                      Êtes-vous sur de supprimer la liaison entre cette liste et l'évènement <b>{event.title}</b> ?
                      {events.length === 1 && !isPublic
                        ? ' La liste ne sera plus dans aucun évènement : les participants ne la verront plus.'
                        : null}
                    </>
                  }
                  variant="destructive-ghost"
                  destructive
                  onClick={() => detachEventFromWishlist(event.id)}
                  disabled={loading}
                >
                  <Trash2 />
                </ConfirmIconButton>
              }
            />
          </li>
        ))}
      </ul>
    </Card>
  );
};
