import type { SecretSantaListPageQuery } from '../../gql';

import { Link } from '@tanstack/react-router';
import { DateTime } from 'luxon';
import { match, P } from 'ts-pattern';

import { EventKind, SecretSantaStatus } from '../../gql';
import { cn } from '../../utils/cn';
import { wholeEurosFormatter } from '../../utils/currency.utils';
import { isPastDay } from '../../utils/date.utils';
import { Card } from '../common/Card';
import { EditEventTab } from '../event/edit-event-tab';
import { Badge } from '../ui/badge';

type SecretSantaListItem = Extract<
  SecretSantaListPageQuery['mySecretSantas'],
  { __typename: 'GetSecretSantasPagedResponse' }
>['data'][number];

/** A Secret Santa made on its own has its page; the others live in their event. */
export const SecretSantaCard = ({ secretSanta }: { secretSanta: SecretSantaListItem }) => {
  const { event, status, budget, users } = secretSanta;
  const eventId = event.id;
  const date = DateTime.fromISO(event.eventDate);
  const isPast = isPastDay(event.eventDate);
  const isDrawn = status === SecretSantaStatus.Started;

  const content = (
    <>
      <time
        dateTime={date.toISODate() ?? undefined}
        className={cn(
          'flex w-14 shrink-0 flex-col items-center rounded-xl bg-secondary py-2 text-secondary-foreground',
          isPast && 'grayscale',
        )}
      >
        <span className="font-heading font-semibold text-xl leading-none">{date.toFormat('dd')}</span>
        <span className="mt-1 text-xs">{date.toLocaleString({ month: 'short' })}</span>
      </time>
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate font-heading font-semibold text-lg', isPast && 'text-muted-foreground')}>
          {event.title}
        </span>
        <span className="block text-muted-foreground text-sm">
          {users.length} participant{users.length > 1 ? 's' : ''}
          {budget ? ` · ${wholeEurosFormatter.format(budget)} maximum` : ''}
        </span>
        <Badge className="mt-2" variant={isDrawn ? 'success' : 'warning'}>
          {isDrawn ? 'Tirage fait' : 'Tirage à venir'}
        </Badge>
      </span>
    </>
  );
  const link = match({ kind: event.kind, isDrawn })
    .with({ kind: EventKind.SecretSanta }, () => (
      <Link to="/secret-santas/$eventId" params={{ eventId }}>
        {content}
      </Link>
    ))
    .with({ kind: EventKind.Event, isDrawn: true }, () => (
      <Link to="/events/$eventId" params={{ eventId }}>
        {content}
      </Link>
    ))
    .with({ kind: EventKind.Event, isDrawn: P.boolean }, () => (
      <Link to="/events/$eventId/edit" params={{ eventId }} search={{ tab: EditEventTab.secretSanta }}>
        {content}
      </Link>
    ))
    .exhaustive();

  return (
    <Card asChild interactive className={cn('flex h-full items-center gap-4 md:p-4', isPast && 'bg-muted shadow-none')}>
      {link}
    </Card>
  );
};
