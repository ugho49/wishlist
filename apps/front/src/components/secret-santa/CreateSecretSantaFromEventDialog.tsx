import type { RootState } from '../../core/store';

import { Link } from '@tanstack/react-router';
import { DateTime } from 'luxon';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { AttendeeRole, EventKind, isRejection, rejectionMessage, useEventSelectAvailableEventsQuery } from '../../gql';
import { TabValues } from '../../routes/_authenticated/_with-layout/events/$eventId/edit';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Spinner } from '../ui/feedback';

const mapCurrentUserId = (state: RootState) => state.auth.user?.id;

const ADMIN_ROLES: AttendeeRole[] = [AttendeeRole.Creator, AttendeeRole.Admin];

export type CreateSecretSantaFromEventDialogProps = {
  open: boolean;
  onClose: () => void;
};

/** The upcoming events the current user can run a Secret Santa in. */
export const CreateSecretSantaFromEventDialog = ({ open, onClose }: CreateSecretSantaFromEventDialogProps) => {
  const currentUserId = useSelector(mapCurrentUserId);
  const { data, isLoading: loading } = useEventSelectAvailableEventsQuery(
    { filters: { limit: 100, onlyFuture: true, kind: EventKind.Event } },
    { enabled: open, select: d => d.events },
  );
  const pagedEvents = data?.__typename === 'GetEventsPagedResponse' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const adminEvents = useMemo(
    () =>
      (pagedEvents?.data ?? []).filter(event =>
        event.attendees.some(attendee => attendee.user?.id === currentUserId && ADMIN_ROLES.includes(attendee.role)),
      ),
    [pagedEvents?.data, currentUserId],
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Dans quel évènement ?"
      description="Le tirage se fera entre les invités de l'évènement."
    >
      {queryRejection ? <Alert severity="error">{rejectionMessage(queryRejection)}</Alert> : null}
      {loading ? <Spinner className="mx-auto my-6" /> : null}
      {pagedEvents && adminEvents.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-muted-foreground text-sm">Vous n'organisez aucun évènement à venir.</p>
          <Button asChild variant="secondary">
            <Link to="/events/new" onClick={onClose}>
              Créer un évènement
            </Link>
          </Button>
        </div>
      ) : null}
      <ul className="-mx-2">
        {adminEvents.map(event => (
          <li key={event.id}>
            <Link
              to="/events/$eventId/edit"
              params={{ eventId: event.id }}
              search={{ tab: TabValues.secretSanta }}
              onClick={onClose}
              className="flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
                {event.icon ?? '📅'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{event.title}</span>
                <span className="block text-muted-foreground text-xs">
                  {DateTime.fromISO(event.eventDate).toLocaleString(DateTime.DATE_MED)}
                  {event.secretSanta ? ' · Secret Santa déjà créé' : ''}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Dialog>
  );
};
