import type { PushJobPayload } from '../../core/push/push.type';

import { Injectable } from '@znight/core';
import { Job } from 'bullmq';

import { MESSAGE_RETENTION, QueueProcessorBase } from '../../core/queue/queue.type';
import { QueueName } from '../../core/queue/queues.definitions';
import { DeliverPushNotificationUseCase } from '../application/command/deliver-push-notification.use-case';

@Injectable()
export class PushNotificationProcessor extends QueueProcessorBase {
  readonly queueName = QueueName.PUSH_NOTIFICATIONS;

  constructor(private readonly deliverPushNotificationUseCase: DeliverPushNotificationUseCase) {
    super({ concurrency: 10, retention: MESSAGE_RETENTION });
  }

  async process(job: Job<PushJobPayload>) {
    await this.deliverPushNotificationUseCase.execute(job.data);
  }
}
