import { DateTime } from 'luxon';

import { APP_TIME_ZONE } from '../../core/common/calendar-day';

/** Resend stops at 100 emails a day: the other half is for the codes, the passwords and the other notifications. */
export const NEWS_DAILY_LIMIT = 50;

/** In France, after the daily digest of the new items. */
export const NEWS_SENDING_HOUR = 11;

export function nextNewsBatchAt(now: DateTime = DateTime.now()): Date {
  const today = now.setZone(APP_TIME_ZONE).startOf('day').set({ hour: NEWS_SENDING_HOUR });
  return (today > now ? today : today.plus({ days: 1 })).toJSDate();
}
