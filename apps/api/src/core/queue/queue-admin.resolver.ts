import type { AdminQueuesResult } from '../../gql/generated-types';

import { Query, Resolver } from '@znight/graphql';

import { IsAdmin } from '../../auth/infrastructure/decorators/admin.decorator';
import { QueueConfig } from './queue.config';

@IsAdmin()
@Resolver()
export class QueueAdminResolver {
  constructor(private readonly config: QueueConfig) {}

  /** The address comes from here rather than from the code of the frontend, which anyone can read. */
  @Query()
  adminQueues(): AdminQueuesResult {
    return { __typename: 'AdminQueues', dashboardUrl: this.config.dashboardUrl };
  }
}
