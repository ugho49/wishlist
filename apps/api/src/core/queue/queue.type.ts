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
  retention?: QueueRetention;
  repeat?: Omit<RepeatOptions, 'key'>;
};

const defaultOptions = { concurrency: 1, retention: DEFAULT_RETENTION } satisfies QueueProcessorOptions;

export abstract class QueueProcessorBase {
  public readonly options: QueueProcessorOptions & { retention: QueueRetention };

  abstract readonly queueName: QueueName;
  abstract process(job: Job): Promise<void>;

  constructor(options: QueueProcessorOptions = defaultOptions) {
    this.options = { ...defaultOptions, ...options };
  }
}
