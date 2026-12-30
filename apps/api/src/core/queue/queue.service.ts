import { Container, Injectable, type OnStart, type OnStop } from '@znight/core';
import { getLogger } from '@znight/observability';
import { DelayedError, Job, type JobsOptions, Queue, UnrecoverableError, Worker } from 'bullmq';
import Redis from 'ioredis';

import { QueueConfig } from './queue.config';
import { QUEUE_JOB_SCOPE_TOKEN, QUEUE_MESSAGE_ID_SCOPE_TOKEN } from './queue.context';
import { PostponeJobError, QueueProcessorBase, type QueueProcessorOptions, type QueueRetention } from './queue.type';
import { QueueName, type QueueNamePayloadMap } from './queues.definitions';

@Injectable()
export class QueueService implements OnStart, OnStop {
  private readonly logger = getLogger(QueueService.name);
  private readonly workers: Worker[] = [];
  private readonly queues: Map<QueueName, Queue> = new Map();
  private readonly connection: Redis;

  constructor(
    private readonly processors: QueueProcessorBase[],
    private readonly config: QueueConfig,
    private readonly container: Container,
  ) {
    this.connection = new Redis({
      host: this.config.host,
      port: this.config.port,
      password: this.config.password || undefined,
      db: this.config.db,
      maxRetriesPerRequest: null,
    });
  }

  async addJob<T extends QueueName>(
    queueName: T,
    jobName: string,
    payload: QueueNamePayloadMap[T],
    options?: JobsOptions,
  ) {
    await this.getQueue(queueName).add(jobName, payload, options);
  }

  private getQueue(queueName: QueueName): Queue {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }
    return queue;
  }

  /** The jobs that wait for another try, and those that failed for good and are still kept. */
  async countTroubledJobs(queueName: QueueName): Promise<{ waiting: number; failed: number }> {
    const queue = this.getQueue(queueName);
    const [waiting, failed] = await Promise.all([queue.getDelayedCount(), queue.getFailedCount()]);
    return { waiting, failed };
  }

  async onStart() {
    for (const queueName of Object.values(QueueName)) {
      const matchingProcessors = this.processors.filter(candidate => candidate.queueName === queueName);

      if (matchingProcessors.length === 0) {
        throw new Error(`No queue processor found for queue ${queueName}`);
      }

      if (matchingProcessors.length > 1) {
        throw new Error(`Multiple queue processors found for queue ${queueName}`);
      }

      const processor = matchingProcessors[0];
      if (!processor) {
        throw new Error(`No queue processor found for queue ${queueName}`);
      }

      const processorName = processor.constructor.name;

      const worker = this.createWorker(queueName, processorName, processor);
      this.workers.push(worker);

      const { retention } = processor.options;
      const queue = this.createQueue(queueName, processor.options);
      this.queues.set(queueName, queue);
      await this.removeExpiredJobs(queue, retention);

      if (processor.options.repeat) {
        if (!this.config.scheduledJobsEnabled) {
          this.logger.info(`Scheduled jobs are not enabled, skipping repeatable job for queue ${queueName}`);
          continue;
        }

        await queue.upsertJobScheduler(queueName, processor.options.repeat, {
          name: queueName,
          data: {},
        });
        this.logger.info(`Registered repeatable job for queue ${queueName}`);
      }
    }

    this.startAllWorkers();
  }

  async onStop() {
    await this.stopAllWorkers();
    await Promise.all([...this.queues.values()].map(queue => queue.close()));
  }

  /** Also runs when the application failed to start (onStop did not run): closes the Redis connection. */
  [Symbol.dispose]() {
    this.connection.disconnect();
  }

  /** BullMQ removes old jobs when another one finishes: a quiet queue would keep them, and so would a shorter retention. */
  private async removeExpiredJobs(queue: Queue, retention: QueueRetention) {
    try {
      await queue.clean(retention.completed * 1000, 0, 'completed');
      await queue.clean(retention.failed * 1000, 0, 'failed');
    } catch (error) {
      this.logger.warn(`Fail to remove the expired jobs of queue ${queue.name}`, { error });
    }
  }

  private startAllWorkers() {
    this.logger.info('Starting all workers');
    for (const worker of this.workers) {
      void worker.run();
    }
    this.logger.info('All workers started');
  }

  private async stopAllWorkers() {
    this.logger.info('Stopping all workers');
    await Promise.all(this.workers.map(worker => worker.close()));
    this.logger.info('All workers are stopped');
  }

  private createWorker(queueName: QueueName, processorName: string, processor: QueueProcessorBase) {
    return new Worker(
      queueName,
      async (job: Job<QueueNamePayloadMap[QueueName]>, token) => {
        const messageId = Bun.randomUUIDv7();
        const jobContext = { id: job.id, name: job.name, handler: `${processorName}.process`, queueName };

        // The logger reads messageId and job from the scope (scopeFields): every entry written while
        // the job runs (processor, use cases, mail providers) carries them.
        await this.container.runInScope(async () => {
          this.logger.info(`Message ${messageId} received, forwarding to handlers`);

          try {
            await processor.process(job);
          } catch (error) {
            if (error instanceof PostponeJobError) {
              this.logger.warn(`Message ${messageId} postponed`, { until: error.until, reason: error.message });
              await job.moveToDelayed(error.until.getTime(), token);
              // Tells BullMQ that the job has already been moved
              throw new DelayedError();
            }

            this.logger.error(`Message ${messageId} rejected due to handler error.`, { error });
            if (this.isLost(job, error)) await this.reportLost(processor, job);
            throw error;
          }
        }, [
          [QUEUE_MESSAGE_ID_SCOPE_TOKEN, messageId],
          [QUEUE_JOB_SCOPE_TOKEN, jobContext],
        ]);
      },
      {
        connection: this.connection,
        concurrency: processor.options.concurrency,
        autorun: false,
      },
    );
  }

  private isLost(job: Job, error: unknown): boolean {
    return error instanceof UnrecoverableError || job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
  }

  private async reportLost(processor: QueueProcessorBase, job: Job) {
    try {
      await processor.onLost?.(job);
    } catch (error) {
      this.logger.error('Fail to report a lost message', { error });
    }
  }

  private createQueue(
    queueName: QueueName,
    { attempts, retention }: Pick<Required<QueueProcessorOptions>, 'attempts' | 'retention'>,
  ) {
    return new Queue(queueName, {
      connection: this.connection,
      defaultJobOptions: {
        removeOnComplete: { age: retention.completed },
        removeOnFail: { age: retention.failed },
        attempts,
        backoff: {
          type: 'exponential',
          delay: 3000,
          jitter: 0.5,
        },
      },
    });
  }
}
