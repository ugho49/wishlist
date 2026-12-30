import type { MailPayload, MailProvider } from './mail.type';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { Job, UnrecoverableError } from 'bullmq';

import { MESSAGE_RETENTION, PostponeJobError, QueueProcessorBase } from '../queue/queue.type';
import { QueueName } from '../queue/queues.definitions';
import { canWaitForTomorrow, MailQuotaExceededError } from './mail.type';
import { MailLostEvent } from './mail-lost.event';
import { MailQuotaReachedEvent } from './mail-quota-reached.event';
import { PostponedMails } from './postponed-mails';

/** About 10 minutes, for a provider that is down: less than the 15 minutes of a password link. */
const NUMBER_OF_ATTEMPTS = 9;

@Injectable()
export class MailProcessor extends QueueProcessorBase {
  readonly queueName = QueueName.MAILS;

  constructor(
    private readonly mailProvider: MailProvider,
    private readonly postponedMails: PostponedMails,
    private readonly eventBus: EventPublisher,
  ) {
    super({ concurrency: 5, attempts: NUMBER_OF_ATTEMPTS, retention: MESSAGE_RETENTION });
  }

  async process(job: Job<MailPayload>) {
    try {
      await this.mailProvider.send(job.data);
    } catch (error) {
      if (!(error instanceof MailQuotaExceededError)) throw error;

      await this.eventBus.publish(new MailQuotaReachedEvent());

      const place = canWaitForTomorrow(job.data.template)
        ? await this.postponedMails.takePlace(new Date(job.timestamp))
        : undefined;
      throw place ? new PostponeJobError(place, error.message) : new UnrecoverableError(error.message);
    }
  }

  override async onLost(job: Job<MailPayload>) {
    await this.eventBus.publish(new MailLostEvent({ template: job.data.template }));
  }
}
