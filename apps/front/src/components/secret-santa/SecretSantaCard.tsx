import type { SecretSantaListPageQuery } from '../../gql';

import { Link } from '@tanstack/react-router';
import { DateTime } from 'luxon';
import { match, P } from 'ts-pattern';

import { EventKind, SecretSantaStatus } from '../../gql';
import { TabValues } from '../../routes/_authenticated/_with-layout/events/$eventId/edit';
import { cn } from '../../utils/cn';
import { wholeEurosFormatter } from '../../utils/currency.utils';
import { isPastDay } from '../../utils/date.utils';
import { Badge } from '../ui/badge';

type SecretSantaListItem = Extract<
  SecretSantaListPageQuery['mySecretSantas'],
  { __typename: 'GetSecretSantasPagedResponse' }
>['data'][number];

const CARD_CLASSES =
  'flex h-full items-center gap-4 rounded-2xl border bg-card p-4 shadow-soft transition-shadow hover:shadow-lifted focus-visible:outline-2 focus-visible:outline-ring';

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
        className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-secondary py-2 text-secondary-foreground"
      >
        <span className="font-heading font-semibold text-xl leading-none">{date.toFormat('dd')}</span>
        <span className="mt-1 text-xs">{date.toLocaleString({ month: 'short' })}</span>
      </time>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-heading font-semibold text-lg">{event.title}</span>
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
  const className = cn(CARD_CLASSES, isPast && 'opacity-60');

  return match({ kind: event.kind, isDrawn })
    .with({ kind: EventKind.SecretSanta }, () => (
      <Link to="/secret-santas/$eventId" params={{ eventId }} className={className}>
        {content}
      </Link>
    ))
    .with({ kind: EventKind.Event, isDrawn: true }, () => (
      <Link to="/events/$eventId" params={{ eventId }} className={className}>
        {content}
      </Link>
    ))
    .with({ kind: EventKind.Event, isDrawn: P.boolean }, () => (
      <Link
        to="/events/$eventId/edit"
        params={{ eventId }}
        search={{ tab: TabValues.secretSanta }}
        className={className}
      >
        {content}
      </Link>
    ))
    .exhaustive();
};
