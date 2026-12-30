import type { RateLimiter } from '../rate-limit/rate-limiter';

import { createMock } from '../../../test-utils/mocks';
import { BusinessRuleException } from '../common/business-rule.exception';
import { POSTPONED_MAILS_PER_DAY, PostponedMails } from './postponed-mails';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('PostponedMails', () => {
  const rateLimiter = createMock<RateLimiter>();
  const postponedMails = new PostponedMails(rateLimiter);
  const now = new Date('2026-12-30T18:00:00Z');

  /** The days that have no place left. */
  const fillDays = (...days: string[]) =>
    rateLimiter.consume.mockImplementation(([rule]) =>
      days.some(day => rule?.key.endsWith(day))
        ? Promise.reject(new BusinessRuleException('RATE_LIMITED', 'Full'))
        : Promise.resolve(),
    );

  beforeEach(() => {
    mock.clearAllMocks();
    fillDays();
  });

  it('should wait for the next quota, just after midnight UTC', async () => {
    expect(await postponedMails.takePlace(now, now)).toEqual(new Date('2026-12-31T00:05:00Z'));
    expect(rateLimiter.consume).toHaveBeenCalledExactlyOnceWith([
      { key: 'postponed-mails:2026-12-31', limit: POSTPONED_MAILS_PER_DAY, windowSeconds: 691_200 },
    ]);
  });

  it('should go on to the first day that has a place left', async () => {
    fillDays('2026-12-31', '2027-01-01');

    expect(await postponedMails.takePlace(now, now)).toEqual(new Date('2027-01-02T00:05:00Z'));
  });

  it('should give up on an email that has waited for a week', async () => {
    const queuedAt = new Date('2026-12-24T18:00:00Z');

    expect(await postponedMails.takePlace(queuedAt, now)).toEqual(new Date('2026-12-31T00:05:00Z'));
    expect(await postponedMails.takePlace(queuedAt, new Date('2026-12-31T00:05:01Z'))).toBeUndefined();
  });

  it('should not hide a failure of Valkey', async () => {
    rateLimiter.consume.mockRejectedValue(new Error('Connection is closed'));

    await expect(postponedMails.takePlace(now, now)).rejects.toThrow('Connection is closed');
  });
});
