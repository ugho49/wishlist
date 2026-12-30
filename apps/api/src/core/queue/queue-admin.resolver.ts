import type { AdminQueuesResult } from '../../gql/generated-types';

import { Query, Resolver } from '@znight/graphql';

import { IsAdmin } from '../../auth/infrastructure/decorators/admin.decorator';
import { QueueConfig } from './queue.config';
import { QueueService } from './queue.service';
import { QueueName } from './queues.definitions';

@IsAdmin()
@Resolver()
export class QueueAdminResolver {
  constructor(
    private readonly config: QueueConfig,
    private readonly queueService: QueueService,
  ) {}

  /** The address comes from here rather than from the code of the frontend, which anyone can read. */
  @Query()
  async adminQueues(): Promise<AdminQueuesResult> {
    const mails = await this.queueService.countTroubledJobs(QueueName.MAILS);

    return {
      __typename: 'AdminQueues',
      dashboardUrl: this.config.dashboardUrl,
      waitingMailsCount: mails.waiting,
      lostMailsCount: mails.failed,
    };
  }
}
