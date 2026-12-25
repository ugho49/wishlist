import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';

import { isPastDay } from './date.utils';

describe('isPastDay', () => {
  it.each([
    ['the day before', '2026-12-23T23:59', false],
    ['when the day starts', '2026-12-24T00:00', false],
    ['at the end of the day', '2026-12-24T23:59', false],
    ['the day after', '2026-12-25T00:00', true],
  ])('tells %s', (_, now, expected) => {
    expect(isPastDay('2026-12-24', DateTime.fromISO(now))).toBe(expected);
  });
});
