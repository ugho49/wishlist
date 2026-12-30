import type { Job, RepeatOptions } from 'bullmq';
import type { QueueName } from './queues.definitions';

/** How long the finished jobs of a queue stay in Valkey (and in the BullMQ dashboard), in seconds. */
export type QueueRetention = { completed: number; failed: number };

const ONE_HOUR = 60 * 60;
const ONE_DAY = 24 * ONE_HOUR;

const DEFAULT_RETENTION: QueueRetention = { completed: 30 * ONE_DAY, failed: 90 * ONE_DAY };
/** For the jobs whose payload is a message to someone: its links, its content, its recipient. */
export const MESSAGE_RETENTION: QueueRetention = { completed: ONE_HOUR, failed: 7 * ONE_DAY };

export type QueueProcessorOptions = {
  concurrency: number;
  /** The wait doubles after each one: 3 seconds, then 6, 12... */
  attempts?: number;
  retention?: QueueRetention;
  repeat?: Omit<RepeatOptions, 'key'>;
};

const defaultOptions = { concurrency: 1, attempts: 5, retention: DEFAULT_RETENTION } satisfies QueueProcessorOptions;

/** Thrown by a processor to run the job again at that time. It does not count as an attempt. */
export class PostponeJobError extends Error {
  constructor(
    readonly until: Date,
    reason: string,
  ) {
    super(reason);
  }
}

export abstract class QueueProcessorBase {
  public readonly options: QueueProcessorOptions & { attempts: number; retention: QueueRetention };

  abstract readonly queueName: QueueName;
  abstract process(job: Job): Promise<void>;
  /** The job has just failed for the last time. */
  onLost?(job: Job): Promise<void>;

  constructor(options: QueueProcessorOptions = defaultOptions) {
    this.options = { ...defaultOptions, ...options };
  }
}
