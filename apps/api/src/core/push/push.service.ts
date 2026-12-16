import { Injectable, type Lazy } from '@znight/core';
import { getLogger } from '@znight/observability';

import { QueueService } from '../queue/queue.service';
import { QueueName } from '../queue/queues.definitions';
import { type PushJobPayload } from './push.type';

@Injectable()
export class PushService {
  private readonly logger = getLogger(PushService.name);

  // Lazy: QueueService -> processors -> use cases -> PushService
  constructor(private readonly queueService: Lazy<QueueService>) {}

  /** Queues a message for one device: a failed delivery is retried without resending to the others. */
  async sendPush(payload: PushJobPayload) {
    this.logger.info(`Publishing to queue ${QueueName.PUSH_NOTIFICATIONS} in order to be processed`, {
      subscriptionId: payload.subscriptionId,
      tag: payload.message.tag,
    });

    await this.queueService.get().addJob(QueueName.PUSH_NOTIFICATIONS, 'send-push', payload);
  }
}
