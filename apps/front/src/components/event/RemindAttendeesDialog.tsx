import type { AttendeeId, EventId } from '@wishlist/common';
import type { EventAttendeesWithoutWishlistQuery } from '../../gql';

import { useQueryClient } from '@tanstack/react-query';
import { MailPlus } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';

import { OPTIONAL_QUERY } from '../../core/query-client';
import { BusinessRuleCode, useEventAttendeesWithoutWishlistQuery, useRemindEventAttendeesMutation } from '../../gql';
import { useSettle, useToast } from '../../hooks';
import { useCurrentUserId } from '../../hooks/useCurrentUserId';
import { useMustConfirmEmail } from '../../hooks/useMustConfirmEmail';
import { cn } from '../../utils/cn';
import { EmptyState } from '../common/EmptyState';
import { QueryErrorAlert } from '../common/QueryErrorAlert';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { Checkbox, ChoiceLabel } from '../ui/choice';
import { Dialog } from '../ui/dialog';
import { Spinner } from '../ui/feedback';
import { ConfirmEmailButton } from '../user/ConfirmEmail';
import { attendeeInitials, attendeeName } from './attendee-name';
import { REMINDERS_RATE_LIMITED_MESSAGE } from './event.messages';

type AttendeeWithoutWishlist = Extract<
  EventAttendeesWithoutWishlistQuery['event'],
  { __typename: 'Event' }
>['attendeesWithoutWishlist'][number];

const attendeeStatus = (attendee: AttendeeWithoutWishlist): string => {
  const lastReminder = attendee.lastRemindedAt ? DateTime.fromISO(attendee.lastRemindedAt).toRelative() : undefined;

  // Someone without an account gets a single reminder
  if (!attendee.canBeReminded && !attendee.user) return 'Pas encore de compte, déjà relancé une fois';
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
  const currentUserId = useCurrentUserId();
  const mustConfirmEmail = useMustConfirmEmail();
  const { addToast } = useToast();
  const settle = useSettle();
  const queryClient = useQueryClient();
  // Every remindable attendee is selected by default: only the ones the user unticks are kept.
  const [unselectedIds, setUnselectedIds] = useState<Set<AttendeeId>>(new Set());

  const query = useEventAttendeesWithoutWishlistQuery(
    { eventId },
    { ...OPTIONAL_QUERY, enabled: open, select: d => d.event },
  );
  const { data, isLoading } = query;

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

  const { mutateAsync: remindAttendees, isPending } = useRemindEventAttendeesMutation();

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
    const reminded = await settle(remindAttendees({ eventId, attendeeIds: selectedIds }), {
      messages: { [BusinessRuleCode.RateLimited]: REMINDERS_RATE_LIMITED_MESSAGE },
    });
    if (!reminded) return;
    const { remindedCount } = reminded;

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
    void queryClient.invalidateQueries({ queryKey: useEventAttendeesWithoutWishlistQuery.getKey({ eventId }) });
    close();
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
          {attendees.length > 0 && mustConfirmEmail && <ConfirmEmailButton />}
          {attendees.length > 0 && !mustConfirmEmail && (
            <Button onClick={sendReminder} disabled={selectedIds.length === 0} loading={isPending}>
              <MailPlus aria-hidden />
              Relancer ({selectedIds.length})
            </Button>
          )}
        </>
      }
    >
      {isLoading && <Spinner className="mx-auto my-8 size-8" />}

      <QueryErrorAlert query={query} />

      {data && attendees.length === 0 && (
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
            Ces participants n'ont pas encore ajouté d'idées de cadeaux pour cet évènement.{' '}
            {mustConfirmEmail
              ? 'Confirmez votre adresse email pour les relancer.'
              : 'Ils recevront un email pour les inviter à remplir leur liste.'}
          </p>
          <ul className="mt-3 divide-y">
            {attendees.map(attendee => {
              const disabled = !attendee.canBeReminded || isPending || mustConfirmEmail;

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
