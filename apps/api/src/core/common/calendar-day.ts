import { DateTime } from 'luxon';

/** The users are in France: a day starts and ends there, not at the UTC midnight of the server. */
export const APP_TIME_ZONE = 'Europe/Paris';

/**
 * Whether a calendar day is over. `day` holds a date without time (a Postgres `date`), read as midnight UTC: comparing
 * it with the current instant would end the day as soon as it starts.
 */
export function isPastDay(day: Date, now: DateTime = DateTime.now()): boolean {
  const isoDay = DateTime.fromJSDate(day, { zone: 'utc' }).toISODate() ?? '';
  return isoDay < (now.setZone(APP_TIME_ZONE).toISODate() ?? '');
}
