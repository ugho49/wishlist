import type { EventListItem } from './event.types';

import { Link } from '@tanstack/react-router';
import { DateTime } from 'luxon';

import { cn } from '../../utils/cn';
import { getCountdown } from '../../utils/countdown.utils';
import { isPastDay } from '../../utils/date.utils';
import { Card } from '../common/Card';
import { Badge } from '../ui/badge';
import { EventIcon } from './EventIcon';

const COUNTDOWN_VARIANTS = { success: 'success', accent: 'secondary' } as const;

export type EventCardProps = {
  event: EventListItem;
};

export const EventCard = ({ event }: EventCardProps) => {
  const numberOfAttendees = event.attendees.length;
  const numberOfWishlists = event.wishlistIds.length;
  const past = isPastDay(event.eventDate);
  const countdown = getCountdown(event.eventDate);

  return (
    <Card
      asChild
      interactive
      className={cn('animated fadeIn fast flex h-full flex-col gap-4 p-4 md:p-5', past && 'bg-muted shadow-none')}
    >
      <Link to="/events/$eventId" params={{ eventId: event.id }}>
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary',
              past && 'opacity-60 grayscale',
            )}
          >
            <EventIcon icon={event.icon ?? undefined} />
          </span>
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                'truncate font-heading font-semibold text-lg leading-snug',
                past ? 'text-muted-foreground' : 'text-foreground',
              )}
            >
              {event.title}
            </p>
            <p className="text-muted-foreground text-sm">
              {DateTime.fromISO(event.eventDate).toLocaleString(DateTime.DATE_MED)}
            </p>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 text-muted-foreground text-sm">
          <span>
            {numberOfAttendees} {numberOfAttendees > 1 ? 'participants' : 'participant'} · {numberOfWishlists}{' '}
            {numberOfWishlists > 1 ? 'listes' : 'liste'}
          </span>
          <Badge variant={countdown.className ? COUNTDOWN_VARIANTS[countdown.className] : 'outline'}>
            {countdown.label}
          </Badge>
        </div>
      </Link>
    </Card>
  );
};
