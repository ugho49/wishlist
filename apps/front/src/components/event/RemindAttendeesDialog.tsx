import type { AttendeeId, EventId } from '@wishlist/common';
import type { RootState } from '../../core/store';
import type { EventAttendeesWithoutWishlistQuery } from '../../gql';

import { useQueryClient } from '@tanstack/react-query';
import { MailPlus } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { match } from 'ts-pattern';

import {
  BusinessRuleCode,
  rejectionMessage,
  rejectionPattern,
  useEventAttendeesWithoutWishlistQuery,
  useRemindEventAttendeesMutation,
} from '../../gql';
import { useToast } from '../../hooks';
import { cn } from '../../utils/cn';
import { EmptyState } from '../common/EmptyState';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { Checkbox, ChoiceLabel } from '../ui/choice';
import { Dialog } from '../ui/dialog';
import { Spinner } from '../ui/feedback';
import { REMINDERS_RATE_LIMITED_MESSAGE } from './event.messages';

type AttendeeWithoutWishlist = Extract<
  EventAttendeesWithoutWishlistQuery['event'],
  { __typename: 'Event' }
>['attendeesWithoutWishlist'][number];

const mapState = (state: RootState) => state.auth.user?.id;

const attendeeName = (attendee: AttendeeWithoutWishlist) =>
  attendee.user ? `${attendee.user.firstName} ${attendee.user.lastName}` : (attendee.pendingEmail ?? '');

const attendeeInitials = (attendee: AttendeeWithoutWishlist) =>
  attendee.user
    ? `${attendee.user.firstName[0] ?? ''}${attendee.user.lastName[0] ?? ''}`.toUpperCase()
    : (attendee.pendingEmail?.[0]?.toUpperCase() ?? '?');

const attendeeStatus = (attendee: AttendeeWithoutWishlist): string => {
  const lastReminder = attendee.lastRemindedAt ? DateTime.fromISO(attendee.lastRemindedAt).toRelative() : undefined;

  if (!attendee.canBeReminded) return `Déjà relancé ${lastReminder ?? 'récemment'}, réessayez plus tard`;

  const status = attendee.user ? "N'a pas encore rempli sa liste" : 'Invitation en attente : pas encore de compte';
  return lastReminder ? `${status} · relancé ${lastReminder}` : status;
};

export type RemindAttendeesDialogProps = {
  open: boolean;
  onClose: () => void;
  eventId: EventId;
};

export const RemindAttendeesDialog = ({ open, onClose, eventId }: RemindAttendeesDialogProps) => {
  const currentUserId = useSelector(mapState);
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  // Every remindable attendee is selected by default: only the ones the user unticks are kept.
  const [unselectedIds, setUnselectedIds] = useState<Set<AttendeeId>>(new Set());

  const { data, isLoading } = useEventAttendeesWithoutWishlistQuery(
    { eventId },
    { enabled: open, select: d => d.event },
  );

  const attendees = useMemo(
    () =>
      data?.__typename === 'Event'
        ? data.attendeesWithoutWishlist.filter(attendee => attendee.user?.id !== currentUserId)
        : [],
    [data, currentUserId],
  );
  const selectedIds = useMemo(
    () => attendees.filter(a => a.canBeReminded && !unselectedIds.has(a.id)).map(a => a.id),
    [attendees, unselectedIds],
  );

  const { mutateAsync: remindAttendees, isPending } = useRemindEventAttendeesMutation({
    onError: () => addToast({ message: "Impossible d'envoyer la relance", variant: 'error' }),
  });

  const close = () => {
    setUnselectedIds(new Set());
    onClose();
  };

  const toggle = (attendeeId: AttendeeId) =>
    setUnselectedIds(current => {
      const next = new Set(current);
      if (next.has(attendeeId)) next.delete(attendeeId);
      else next.add(attendeeId);
      return next;
    });

  const sendReminder = async () => {
    const res = await remindAttendees({ eventId, attendeeIds: selectedIds });
    match(res.remindEventAttendees)
      .with({ __typename: 'RemindEventAttendeesOutput' }, ({ remindedCount }) => {
        addToast(
          remindedCount === 0
            ? {
                message: 'Personne à relancer : ces participants ont rempli leur liste ou ont déjà été relancés',
                variant: 'info',
              }
            : {
                message: `${remindedCount} ${remindedCount > 1 ? 'participants relancés' : 'participant relancé'} par email`,
                variant: 'success',
              },
        );
        void queryClient.invalidateQueries({ queryKey: ['EventAttendeesWithoutWishlist', { eventId }] });
        close();
      })
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited }, () =>
        addToast({ message: REMINDERS_RATE_LIMITED_MESSAGE, variant: 'error' }),
      )
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Relancer les participants"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={isPending}>
            {attendees.length === 0 ? 'Fermer' : 'Annuler'}
          </Button>
          {attendees.length > 0 && (
            <Button onClick={sendReminder} disabled={selectedIds.length === 0} loading={isPending}>
              <MailPlus aria-hidden />
              Relancer ({selectedIds.length})
            </Button>
          )}
        </>
      }
    >
      {isLoading && <Spinner className="mx-auto my-8 size-8" />}

      {!isLoading && attendees.length === 0 && (
        <EmptyState
          genieVariant="wishlist"
          title="Tout le monde a rempli sa liste 🎉"
          subtitle="Aucun participant à relancer pour le moment."
          className="py-4"
        />
      )}

      {!isLoading && attendees.length > 0 && (
        <>
          <p className="text-muted-foreground text-sm">
            Ces participants n'ont pas encore ajouté d'idées de cadeaux pour cet évènement. Ils recevront un email pour
            les inviter à remplir leur liste.
          </p>
          <ul className="mt-3 divide-y">
            {attendees.map(attendee => {
              const disabled = !attendee.canBeReminded || isPending;

              return (
                <li key={attendee.id}>
                  <ChoiceLabel
                    className={cn('py-3', disabled && 'cursor-not-allowed opacity-60')}
                    control={
                      <Checkbox
                        checked={attendee.canBeReminded && !unselectedIds.has(attendee.id)}
                        disabled={disabled}
                        onCheckedChange={() => toggle(attendee.id)}
                      />
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Avatar src={attendee.user?.pictureUrl ?? undefined}>{attendeeInitials(attendee)}</Avatar>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{attendeeName(attendee)}</span>
                        <span className="block text-muted-foreground text-xs">{attendeeStatus(attendee)}</span>
                      </span>
                    </span>
                  </ChoiceLabel>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Dialog>
  );
};
