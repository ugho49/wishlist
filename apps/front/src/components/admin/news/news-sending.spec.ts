import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';

import { newsSendingStatusOf, nextBatchLabel } from './news-sending';

describe('newsSendingStatusOf', () => {
  const startedAt = '2027-01-05T09:00:00Z';

  it.each([
    ['ready', { receivedCount: 0, remainingCount: 200, startedAt: null }],
    ['sending', { receivedCount: 0, remainingCount: 200, startedAt }],
    ['sending', { receivedCount: 50, remainingCount: 150, startedAt }],
    ['paused', { receivedCount: 50, remainingCount: 150, startedAt: null }],
    ['done', { receivedCount: 200, remainingCount: 0, startedAt: null }],
  ] as const)('is %s with %o', (status, progress) => {
    expect(newsSendingStatusOf(progress)).toBe(status);
  });
});

describe('nextBatchLabel', () => {
  const at = (day: number, hour: number) => DateTime.local(2027, 1, day, hour);
  const nextBatchAt = at(5, 11).toISO() as string;

  it('says today or tomorrow', () => {
    expect(nextBatchLabel(nextBatchAt, at(5, 9))).toBe("aujourd'hui à 11 h");
    expect(nextBatchLabel(nextBatchAt, at(4, 17))).toBe('demain à 11 h');
  });
});
