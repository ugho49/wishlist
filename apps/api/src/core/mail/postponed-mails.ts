import { Injectable } from '@znight/core';
import { DateTime } from 'luxon';

import { type RateLimiter, tryConsume } from '../rate-limit/rate-limiter';

/**
 * The postponed emails that leave on the same day, out of the 100 of Resend: 50 are for the news
 * (`NEWS_DAILY_LIMIT`), the others for the codes, the passwords and the emails of that day.
 */
export const POSTPONED_MAILS_PER_DAY = 30;

/** As long as a message is kept once it has failed. Later than that, it is no longer news to anybody. */
const LONGEST_WAIT_IN_DAYS = 7;

/** Gives the refused emails another day, a few at a time: all together, they would use up the next quota too. */
@Injectable()
export class PostponedMails {
  constructor(private readonly rateLimiter: RateLimiter) {}

  /** Takes a place on the first day that has one left. Undefined when it is too late for this email. */
  async takePlace(queuedAt: Date, now = new Date()): Promise<Date | undefined> {
    const latest = DateTime.fromJSDate(queuedAt).plus({ days: LONGEST_WAIT_IN_DAYS });
    // The quota starts again at midnight UTC. A few minutes later, for the clocks that differ
    const firstPlace = DateTime.fromJSDate(now, { zone: 'utc' }).startOf('day').plus({ days: 1, minutes: 5 });

    for (let place = firstPlace; place <= latest; place = place.plus({ days: 1 })) {
      const taken = await tryConsume(this.rateLimiter, {
        key: `postponed-mails:${place.toISODate()}`,
        limit: POSTPONED_MAILS_PER_DAY,
        windowSeconds: (LONGEST_WAIT_IN_DAYS + 1) * 86_400,
      });
      if (taken) return place.toJSDate();
    }
    return undefined;
  }
}
