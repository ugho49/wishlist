import type { EventId, WishlistId } from '@wishlist/common';
import type { WishlistEvent } from './wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { MAX_EVENTS_BY_LIST } from '@wishlist/common';
import { Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { match } from 'ts-pattern';

import {
  EventKind,
  isRejection,
  rejectionMessage,
  rejectionPattern,
  useEventSelectAvailableEventsQuery,
  useLinkWishlistToEventMutation,
  useUnlinkWishlistFromEventMutation,
} from '../../gql';
import { useToast } from '../../hooks/useToast';
import { Card } from '../common/Card';
import { ConfirmIconButton } from '../common/ConfirmIconButton';
import { Subtitle } from '../common/Subtitle';
import { SearchEventSelect } from '../event/SearchEventSelect';
import { Alert } from '../ui/alert';
import { WishlistEventSummary } from './WishlistEventSummary';

export type EditWishlistEventsProps = {
  wishlistId: WishlistId;
  events: WishlistEvent[];
  /** A public list can do without any event. */
  isPublic: boolean;
};

export const EditWishlistEvent = ({ wishlistId, events, isPublic }: EditWishlistEventsProps) => {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const { data: availableEventsData, isLoading: availableEventsLoading } = useEventSelectAvailableEventsQuery(
    { filters: { limit: 100, onlyFuture: true, kind: EventKind.Event } },
    { select: d => d.events },
  );
  const availableEvents =
    availableEventsData?.__typename === 'GetEventsPagedResponse' ? availableEventsData.data : undefined;
  const availableEventsRejection =
    availableEventsData && isRejection(availableEventsData) ? availableEventsData : undefined;

  const invalidateWishlist = () => queryClient.invalidateQueries({ queryKey: ['WishlistPage', { wishlistId }] });

  const { mutateAsync: attachEventToWishlistMutation, isPending: attachEventToWishlistPending } =
    useLinkWishlistToEventMutation({
      onError: () =>
        addToast({ message: "Impossible d'ajouter la liaison entre cette liste et cet évènement", variant: 'error' }),
    });

  const { mutateAsync: detachEventFromWishlistMutation, isPending: detachEventFromWishlistPending } =
    useUnlinkWishlistFromEventMutation({
      onError: () =>
        addToast({
          message: 'Impossible de supprimer la liaison entre cette liste et cet évènement',
          variant: 'error',
        }),
    });

  const attachEventToWishlist = async (eventId: EventId) => {
    const res = await attachEventToWishlistMutation({ id: wishlistId, eventId });
    match(res.linkWishlistToEvent)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'La liaison entre cette liste et cet évènement à été ajoutée !', variant: 'info' });
        void invalidateWishlist();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const detachEventFromWishlist = async (eventId: EventId) => {
    const res = await detachEventFromWishlistMutation({ id: wishlistId, eventId });
    match(res.unlinkWishlistFromEvent)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'La liaison entre cette liste et cet évènement à été supprimée !', variant: 'info' });
        void invalidateWishlist();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const loading = useMemo(
    () => attachEventToWishlistPending || detachEventFromWishlistPending,
    [attachEventToWishlistPending, detachEventFromWishlistPending],
  );

  return (
    <Card>
      <Subtitle>Modifier les évènements associés</Subtitle>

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
                    </>
                  }
                  variant="destructive-ghost"
                  destructive
                  onClick={() => detachEventFromWishlist(event.id)}
                  disabled={loading || (events.length === 1 && !isPublic)}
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
