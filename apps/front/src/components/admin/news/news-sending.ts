import type { AdminNewsProgressFragment } from '../../../gql';

import { DateTime } from 'luxon';

export type NewsSendingStatus = 'ready' | 'sending' | 'paused' | 'done';

type Progress = Pick<AdminNewsProgressFragment, 'receivedCount' | 'remainingCount' | 'startedAt'>;

export const newsSendingStatusOf = ({ receivedCount, remainingCount, startedAt }: Progress): NewsSendingStatus => {
  if (remainingCount === 0) return 'done';
  if (startedAt) return 'sending';
  return receivedCount > 0 ? 'paused' : 'ready';
};

/** « demain à 11 h » : a batch leaves every day, at the hour. */
export const nextBatchLabel = (nextBatchAt: string, now: DateTime = DateTime.now()): string => {
  const date = DateTime.fromISO(nextBatchAt);
  return `${date.hasSame(now, 'day') ? "aujourd'hui" : 'demain'} à ${date.hour} h`;
};
