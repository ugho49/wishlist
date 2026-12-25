import { DateTime } from 'luxon';

import { nextNewsBatchAt } from './news-schedule';

describe('nextNewsBatchAt', () => {
  it.each([
    ['before the hour, the same day', '2027-01-05T09:59:00Z', '2027-01-05T10:00:00.000Z'],
    ['once the hour is there, the next day', '2027-01-05T10:00:00Z', '2027-01-06T10:00:00.000Z'],
    ['late in the evening in France, the next day', '2027-01-05T23:30:00Z', '2027-01-06T10:00:00.000Z'],
    ['in summer, at the same hour in France', '2027-07-05T08:00:00Z', '2027-07-05T09:00:00.000Z'],
  ])('%s', (_, now, expected) => {
    expect(nextNewsBatchAt(DateTime.fromISO(now)).toISOString()).toBe(expected);
  });
});
