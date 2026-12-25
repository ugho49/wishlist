import { type ICurrentUser } from '@wishlist/common';
import { Args, Mutation, Query, Resolver } from '@znight/graphql';

import { IsAdmin } from '../../../auth/infrastructure/decorators/admin.decorator';
import { CurrentUser } from '../../../auth/infrastructure/decorators/user.decorator';
import {
  type AdminNewsResult,
  type AdminSendTestNewsResult,
  type AdminSetNewsSendingResult,
} from '../../../gql/generated-types';
import { SendTestNewsUseCase } from '../../application/command/send-test-news.use-case';
import { SetNewsSendingUseCase } from '../../application/command/set-news-sending.use-case';
import { GetNewsSendingUseCase } from '../../application/query/get-news-sending.use-case';
import { notificationMapper } from '../notification.mapper';
import { AdminNewsActiveSchema } from '../notification.schema';

@IsAdmin()
@Resolver()
export class NewsAdminResolver {
  constructor(
    private readonly getNewsSendingUseCase: GetNewsSendingUseCase,
    private readonly setNewsSendingUseCase: SetNewsSendingUseCase,
    private readonly sendTestNewsUseCase: SendTestNewsUseCase,
  ) {}

  @Query()
  async adminNews(): Promise<AdminNewsResult> {
    return notificationMapper.toGqlAdminNews(await this.getNewsSendingUseCase.execute());
  }

  @Mutation()
  async adminSetNewsSending(
    @Args('active', AdminNewsActiveSchema) active: boolean,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<AdminSetNewsSendingResult> {
    await this.setNewsSendingUseCase.execute({ currentUser, active });
    return notificationMapper.toGqlAdminNews(await this.getNewsSendingUseCase.execute());
  }

  @Mutation()
  async adminSendTestNews(@CurrentUser() currentUser: ICurrentUser): Promise<AdminSendTestNewsResult> {
    await this.sendTestNewsUseCase.execute({ currentUser });
    return { __typename: 'VoidOutput', success: true };
  }
}
