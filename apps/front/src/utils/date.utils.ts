import { DateTime } from 'luxon';

/** Whether a calendar day (yyyy-MM-dd) is over. The day itself is not past yet, as for `Event.isFinished` on the API. */
export const isPastDay = (isoDate: string, now: DateTime = DateTime.now()): boolean =>
  DateTime.fromISO(isoDate).endOf('day') < now;
