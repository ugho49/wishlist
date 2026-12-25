import type { ReactNode } from 'react';

import { DateTime } from 'luxon';

import { EventIcon } from '../event/EventIcon';

export type WishlistEventSummaryProps = {
  event: { title: string; icon?: string | null; eventDate: string };
  /** Shown at the end of the row. */
  action?: ReactNode;
};

/** Icon, title and date of an event linked to a list, laid out by the flex row around it. */
export const WishlistEventSummary = ({ event, action }: WishlistEventSummaryProps) => (
  <>
    <span className="flex w-9 shrink-0 justify-center">
      <EventIcon icon={event.icon ?? undefined} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate font-medium">{event.title}</span>
      <span className="block text-muted-foreground text-sm">
        {DateTime.fromISO(event.eventDate).toLocaleString(DateTime.DATE_MED)}
      </span>
    </span>
    {action}
  </>
);
