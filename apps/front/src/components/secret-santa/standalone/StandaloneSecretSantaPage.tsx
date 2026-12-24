import type { EventId } from '@wishlist/common';
import type { RootState } from '../../../core/store';
import type { StandaloneSecretSantaPageQuery } from '../../../gql';
import type { SecretSantaItem } from '../secret-santa.types';

import { Navigate, useSearch } from '@tanstack/react-router';
import { ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { useSelector } from 'react-redux';

import {
  AttendeeRole,
  EventKind,
  isRejection,
  rejectionMessage,
  SecretSantaStatus,
  useStandaloneSecretSantaPageQuery,
} from '../../../gql';
import { RouterLink } from '../../common/RouterLink';
import { SEO } from '../../SEO';
import { Alert } from '../../ui/alert';
import { Button } from '../../ui/button';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { Skeleton } from '../../ui/feedback';
import { DrawCard } from './DrawCard';
import { GiftIdeasCard } from './GiftIdeasCard';
import { MyDrawCard } from './MyDrawCard';
import { MyWishesCard } from './MyWishesCard';
import { OrganizerNote } from './OrganizerNote';
import { ParticipantsCard } from './ParticipantsCard';
import { SecretSantaFacts } from './SecretSantaFacts';
import { SettingsDialog } from './SettingsDialog';
import { useMySecretSantaWishlist } from './useMySecretSantaWishlist';
import { useStandaloneSecretSantaActions } from './useStandaloneSecretSantaActions';

const mapCurrentUserId = (state: RootState) => state.auth.user?.id;

const ORGANIZER_ROLES: AttendeeRole[] = [AttendeeRole.Creator, AttendeeRole.Admin];

type SecretSantaEvent = Extract<StandaloneSecretSantaPageQuery['event'], { __typename: 'Event' }>;

const PageSkeleton = () => (
  <div aria-busy className="flex flex-col gap-4">
    <Skeleton className="h-9 w-2/3" />
    <Skeleton className="h-8 w-1/2 rounded-full" />
    <Skeleton className="h-28 rounded-2xl" />
    <Skeleton className="h-64 rounded-2xl" />
  </div>
);

const SecretSantaContent = ({ event, secretSanta }: { event: SecretSantaEvent; secretSanta: SecretSantaItem }) => {
  const currentUserId = useSelector(mapCurrentUserId);
  const { created } = useSearch({ from: '/_authenticated/_with-layout/secret-santas/$eventId' });
  const actions = useStandaloneSecretSantaActions(event.id, secretSanta.id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { users, budget, description } = secretSanta;
  const started = secretSanta.status === SecretSantaStatus.Started;
  const isPast = DateTime.fromISO(event.eventDate).endOf('day') < DateTime.now();
  const isOrganizer = event.attendees.some(
    ({ user, role }) => user?.id === currentUserId && ORGANIZER_ROLES.includes(role),
  );
  const isParticipant = users.some(({ attendee }) => attendee.user?.id === currentUserId);
  const myWishlistId = useMySecretSantaWishlist({
    eventId: event.id,
    wishlists: event.wishlists,
    currentUserId,
    canOpen: isParticipant && !isPast,
  });
  const myWishes = myWishlistId ? <MyWishesCard wishlistId={myWishlistId} started={started} /> : null;
  const canJoin = !started && !isPast && event.shareToken;

  return (
    <div className="flex flex-col gap-4">
      <SEO title={event.title} description="Votre Secret Santa." canonical={`/secret-santas/${event.id}`} />
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 break-words text-3xl leading-tight">{event.title}</h1>
          {isOrganizer && !started ? (
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil />
              Modifier
            </Button>
          ) : null}
        </div>
        <SecretSantaFacts eventDate={event.eventDate} budget={budget} />
      </header>

      {description ? <OrganizerNote note={description} /> : null}

      {isParticipant && (started || !isOrganizer) ? (
        <MyDrawCard eventId={event.id} eventTitle={event.title} started={started} wishlists={event.wishlists} />
      ) : null}

      {/* The organizer brings people in first, a participant adds wishes first */}
      {isOrganizer ? null : myWishes}

      <ParticipantsCard
        users={users}
        title={event.title}
        joinUrl={canJoin ? `${globalThis.location.origin}/secret-santas/join/${event.shareToken}` : undefined}
        justCreated={created === true}
        actions={isOrganizer ? actions : undefined}
      />

      {isOrganizer ? <DrawCard users={users} started={started} isPast={isPast} actions={actions} /> : null}

      {isOrganizer ? myWishes : null}

      <GiftIdeasCard wishlists={event.wishlists.filter(({ id }) => id !== myWishlistId)} />

      {isOrganizer && !started ? (
        <Button variant="destructive-ghost" size="sm" className="self-center" onClick={() => setDeleting(true)}>
          <Trash2 />
          Supprimer ce Secret Santa
        </Button>
      ) : null}

      {editing ? (
        <SettingsDialog
          title={event.title}
          eventDate={event.eventDate}
          icon={event.icon ?? undefined}
          budget={budget}
          description={description}
          onClose={() => setEditing(false)}
          actions={actions}
        />
      ) : null}
      <ConfirmDialog
        open={deleting}
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          setDeleting(false);
          void actions.remove();
        }}
        title="Supprimer ce Secret Santa ?"
        text="Les participants et les réglages seront définitivement supprimés."
        confirmLabel="Supprimer"
        destructive
      />
    </div>
  );
};

/** The page of a Secret Santa made without an event: everything, for its organizer and its participants. */
export const StandaloneSecretSantaPage = ({ eventId }: { eventId: EventId }) => {
  const { data, isLoading } = useStandaloneSecretSantaPageQuery({ eventId });
  const event = data?.event?.__typename === 'Event' ? data.event : undefined;
  const secretSanta = data?.secretSanta?.__typename === 'SecretSanta' ? data.secretSanta : undefined;

  if (event?.kind === EventKind.Event) {
    return <Navigate to="/events/$eventId" params={{ eventId }} replace />;
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <RouterLink to="/secret-santas" className="mb-3 inline-flex min-h-9 items-center gap-1 text-sm">
        <ChevronLeft className="size-4" aria-hidden />
        Mes Secret Santa
      </RouterLink>
      {isLoading ? <PageSkeleton /> : null}
      {event && secretSanta ? <SecretSantaContent event={event} secretSanta={secretSanta} /> : null}
      {!isLoading && !(event && secretSanta) ? (
        <Alert severity="error">
          {data?.event && isRejection(data.event)
            ? rejectionMessage(data.event)
            : "Ce Secret Santa n'existe pas ou a été supprimé"}
        </Alert>
      ) : null}
    </div>
  );
};
