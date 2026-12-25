import { type UserId } from '@wishlist/common';
import { Loader, Parent, ResolveField, Resolver } from '@znight/graphql';

import { CurrentUserId } from '../../../auth/infrastructure/decorators/user.decorator';
import {
  type CurrentUser as GqlCurrentUser,
  type User as GqlUser,
  type UserAccount,
  UserAccountProvider,
  type UserSession,
} from '../../../gql/generated-types';
import { UserAccountsByUserId, UserSessionsByUserId, VisibleEmailsByUserId } from '../user.dataloader';

@Resolver('User')
export class UserFieldResolver {
  @ResolveField()
  email(@Parent() user: GqlUser, @Loader() emailsLoader: Loader<VisibleEmailsByUserId>): Promise<string | null> {
    return emailsLoader.load(user.id);
  }
}

@Resolver('CurrentUser')
export class CurrentUserFieldResolver {
  @ResolveField()
  async accounts(
    @Parent() user: GqlCurrentUser,
    @CurrentUserId() currentUserId: UserId,
    @Loader() userAccountsLoader: Loader<UserAccountsByUserId>,
  ): Promise<UserAccount[] | null> {
    if (user.id !== currentUserId) return null;

    const accounts = await userAccountsLoader.load(user.id);
    return accounts.filter(account => account.provider !== UserAccountProvider.Password);
  }

  @ResolveField()
  async hasPassword(
    @Parent() user: GqlCurrentUser,
    @Loader() userAccountsLoader: Loader<UserAccountsByUserId>,
  ): Promise<boolean> {
    const accounts = await userAccountsLoader.load(user.id);
    return accounts.some(account => account.provider === UserAccountProvider.Password);
  }

  @ResolveField()
  async sessions(
    @Parent() user: GqlCurrentUser,
    @CurrentUserId() currentUserId: UserId,
    @Loader() userSessionsLoader: Loader<UserSessionsByUserId>,
  ): Promise<UserSession[] | null> {
    if (user.id !== currentUserId) return null;

    return await userSessionsLoader.load(user.id);
  }
}
