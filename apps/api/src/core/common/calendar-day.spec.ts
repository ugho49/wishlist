import { DateTime } from 'luxon';

import { isPastDay } from './calendar-day';
import { describe, expect, it } from 'bun:test';

describe('isPastDay', () => {
  const day = new Date('2026-12-24');
  const at = (iso: string) => DateTime.fromISO(iso, { zone: 'Europe/Paris' });

  it.each([
    ['the day before', '2026-12-23T12:00', false],
    ['when the day starts', '2026-12-24T00:00', false],
    ['at the end of the day', '2026-12-24T23:59', false],
    ['as soon as the next day starts in France', '2026-12-25T00:00', true],
  ])('should tell %s', (_, now, expected) => {
    expect(isPastDay(day, at(now))).toBe(expected);
  });
});
