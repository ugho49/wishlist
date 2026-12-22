import type { ReactNode } from 'react';

import { CalendarDays, Euro, Users } from 'lucide-react';
import { DateTime } from 'luxon';

import { cn } from '../../../utils/cn';
import { wholeEurosFormatter } from '../../../utils/currency.utils';
import { Badge } from '../../ui/badge';

type SecretSantaFactsProps = {
  eventDate: string;
  budget?: number | null;
  participantsCount?: number;
  children?: ReactNode;
  className?: string;
};

/** Date, budget and number of participants, as small labels. */
export const SecretSantaFacts = ({
  eventDate,
  budget,
  participantsCount,
  children,
  className,
}: SecretSantaFactsProps) => (
  <div className={cn('flex flex-wrap gap-2', className)}>
    <Badge size="md" variant="secondary">
      <CalendarDays />
      {DateTime.fromISO(eventDate).toLocaleString(DateTime.DATE_FULL)}
    </Badge>
    <Badge size="md" variant="secondary">
      <Euro />
      {budget ? `${wholeEurosFormatter.format(budget)} maximum` : 'Budget libre'}
    </Badge>
    {participantsCount ? (
      <Badge size="md" variant="secondary">
        <Users />
        {participantsCount} participant{participantsCount > 1 ? 's' : ''}
      </Badge>
    ) : null}
    {children}
  </div>
);
