import type { ICurrentUser } from '@wishlist/common';

import { type UserAccountId, type UserId } from '@wishlist/common';
import { Args, Loader, Mutation, Query, Resolver } from '@znight/graphql';

import { Authenticated, Public } from '../../../auth/infrastructure/decorators/public.metadata';
import { RateLimit } from '../../../auth/infrastructure/decorators/rate-limit.decorator';
import { CurrentUser, CurrentUserId } from '../../../auth/infrastructure/decorators/user.decorator';
import { UserAccountIdSchema } from '../../../core/graphql/id.schema';
import {
  type CancelEmailChangeResult,
  type ChangeUserPasswordInput,
  type ChangeUserPasswordResult,
  type ClosestFriendsResult,
  type ConfirmEmailChangeInput,
  type ConfirmEmailChangeResult,
  type DeleteAccountInput,
  type DeleteAccountResult,
  type GetPendingEmailChangeResult,
  type CurrentUser as GqlCurrentUser,
  type LinkUserToGoogleInput,
  type LinkUserToGoogleResult,
  type PendingEmailChange,
  type RefuseEmailChangeInput,
  type RefuseEmailChangeResult,
  type RegisterUserInput,
  type RegisterUserResult,
  type RemoveUserPictureResult,
  type RequestEmailChangeInput,
  type RequestEmailChangeResult,
  type ResetPasswordInput,
  type ResetPasswordResult,
  type RevokeSessionInput,
  type RevokeSessionResult,
  type SearchUsersResult,
  type SendEmailVerificationResult,
  type SendResetPasswordEmailInput,
  type SendResetPasswordEmailResult,
  type SetSignupSourceInput,
  type SetSignupSourceResult,
  type UnlinkCurrentUserAccountResult,
  type UpdateUserPictureFromAccountInput,
  type UpdateUserPictureFromAccountResult,
  type UpdateUserProfileInput,
  type UpdateUserProfileResult,
  type UserByEmailResult,
  type VerifyEmailInput,
  type VerifyEmailResult,
} from '../../../gql/generated-types';
import { CancelEmailChangeUseCase } from '../../application/command/cancel-email-change.use-case';
import { ConfirmEmailChangeUseCase } from '../../application/command/confirm-email-change.use-case';
import { CreateEmailChangeVerificationUseCase } from '../../application/command/create-email-change-verification.use-case';
import { CreatePasswordVerificationUseCase } from '../../application/command/create-password-verification.use-case';
import { CreateUserUseCase } from '../../application/command/create-user.use-case';
import { DeleteOwnAccountUseCase } from '../../application/command/delete-own-account.use-case';
import { LinkUserToGoogleUseCase } from '../../application/command/link-user-to-google.use-case';
import { RefuseEmailChangeUseCase } from '../../application/command/refuse-email-change.use-case';
import { RemoveUserPictureUseCase } from '../../application/command/remove-user-picture.use-case';
import { ResetUserPasswordUseCase } from '../../application/command/reset-user-password.use-case';
import { RevokeUserSessionUseCase } from '../../application/command/revoke-user-session.use-case';
import { SendEmailVerificationUseCase } from '../../application/command/send-email-verification.use-case';
import { SetSignupSourceUseCase } from '../../application/command/set-signup-source.use-case';
import { UnlinkUserAccountUseCase } from '../../application/command/unlink-user-account.use-case';
import { UpdateUserUseCase } from '../../application/command/update-user.use-case';
import { UpdateUserPasswordUseCase } from '../../application/command/update-user-password.use-case';
import { UpdateUserPictureFromAccountUseCase } from '../../application/command/update-user-picture-from-account.use-case';
import { VerifyEmailUseCase } from '../../application/command/verify-email.use-case';
import { FindUserByEmailUseCase } from '../../application/query/find-user-by-email.use-case';
import { GetClosestFriendsUseCase } from '../../application/query/get-closest-friends.use-case';
import { GetPendingEmailChangeUseCase } from '../../application/query/get-pending-email-change.use-case';
import { SearchUsersInCircleUseCase } from '../../application/query/search-users-in-circle.use-case';
import { SignupSource } from '../../domain/signup-source.enum';
import { CurrentUsersById } from '../user.dataloader';
import { userMapper } from '../user.mapper';
import {
  ChangeUserPasswordInputSchema,
  ClosestFriendsLimitSchema,
  ConfirmEmailChangeInputSchema,
  DeleteAccountInputSchema,
  LinkUserToGoogleInputSchema,
  RefuseEmailChangeInputSchema,
  RegisterUserInputSchema,
  RequestEmailChangeInputSchema,
  ResetPasswordInputSchema,
  RevokeSessionInputSchema,
  SearchUsersKeywordSchema,
  SendResetPasswordEmailInputSchema,
  SetSignupSourceInputSchema,
  toDomainSignupSource,
  UpdateUserPictureFromAccountInputSchema,
  UpdateUserProfileInputSchema,
  UserByEmailSchema,
  VerifyEmailInputSchema,
} from '../user.schema';

@Resolver()
@Authenticated()
export class UserResolver {
  constructor(
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly linkUserToGoogleUseCase: LinkUserToGoogleUseCase,
    private readonly unlinkUserAccountUseCase: UnlinkUserAccountUseCase,
    private readonly updateUserUseCase: UpdateUserUseCase,
    private readonly setSignupSourceUseCase: SetSignupSourceUseCase,
    private readonly updateUserPasswordUseCase: UpdateUserPasswordUseCase,
    private readonly updateUserPictureFromAccountUseCase: UpdateUserPictureFromAccountUseCase,
    private readonly removeUserPictureUseCase: RemoveUserPictureUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly sendEmailVerificationUseCase: SendEmailVerificationUseCase,
    private readonly createEmailChangeVerificationUseCase: CreateEmailChangeVerificationUseCase,
    private readonly cancelEmailChangeUseCase: CancelEmailChangeUseCase,
    private readonly confirmEmailChangeUseCase: ConfirmEmailChangeUseCase,
    private readonly refuseEmailChangeUseCase: RefuseEmailChangeUseCase,
    private readonly getPendingEmailChangeUseCase: GetPendingEmailChangeUseCase,
    private readonly createPasswordVerificationUseCase: CreatePasswordVerificationUseCase,
    private readonly deleteOwnAccountUseCase: DeleteOwnAccountUseCase,
    private readonly resetUserPasswordUseCase: ResetUserPasswordUseCase,
    private readonly revokeUserSessionUseCase: RevokeUserSessionUseCase,
    private readonly searchUsersInCircleUseCase: SearchUsersInCircleUseCase,
    private readonly findUserByEmailUseCase: FindUserByEmailUseCase,
    private readonly getClosestFriendsUseCase: GetClosestFriendsUseCase,
  ) {}

  @Query()
  async currentUser(
    @CurrentUserId() currentUserId: UserId,
    @Loader() currentUsersLoader: Loader<CurrentUsersById>,
  ): Promise<GqlCurrentUser> {
    const user = await currentUsersLoader.load(currentUserId);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  @Query()
  async searchUsers(
    @Args('keyword', SearchUsersKeywordSchema) keyword: string,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<SearchUsersResult> {
    const { users } = await this.searchUsersInCircleUseCase.execute({ currentUser, keyword });

    return {
      __typename: 'SearchUsersOutput',
      users: users.map(user => userMapper.toGqlUser(user)),
    };
  }

  @Query()
  @RateLimit('userByEmail')
  async userByEmail(
    @Args('email', UserByEmailSchema) email: string,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<UserByEmailResult> {
    const { user } = await this.findUserByEmailUseCase.execute({ currentUser, email });

    return {
      __typename: 'UserByEmailOutput',
      user: user ? userMapper.toGqlUser(user) : undefined,
    };
  }

  @Query()
  async closestFriends(
    @Args('limit', ClosestFriendsLimitSchema) limit: number | undefined,
    @CurrentUserId() currentUserId: UserId,
  ): Promise<ClosestFriendsResult> {
    const { users } = await this.getClosestFriendsUseCase.execute({ userId: currentUserId, limit: limit ?? 20 });

    return {
      __typename: 'ClosestFriendsOutput',
      users: users.map(user => userMapper.toGqlUser(user)),
    };
  }

  @Public()
  @Mutation()
  @RateLimit('signUp')
  async registerUser(@Args('input', RegisterUserInputSchema) input: RegisterUserInput): Promise<RegisterUserResult> {
    const { user } = await this.createUserUseCase.execute({
      newUser: {
        email: input.email,
        password: input.password,
        firstname: input.firstname,
        lastname: input.lastname,
        birthday: input.birthday ? new Date(input.birthday) : undefined,
      },
    });

    return userMapper.toGqlCurrentUser(user);
  }

  @Mutation()
  @RateLimit('identityCheck')
  async linkCurrentUserWithGoogle(
    @Args('input', LinkUserToGoogleInputSchema) input: LinkUserToGoogleInput,
    @CurrentUserId() currentUserId: UserId,
  ): Promise<LinkUserToGoogleResult> {
    const { userAccount } = await this.linkUserToGoogleUseCase.execute({
      code: input.code,
      password: input.password,
      userId: currentUserId,
    });

    return userMapper.toGqlUserAccount(userAccount);
  }

  @Mutation()
  async unlinkCurrentUserAccount(
    @Args('accountId', UserAccountIdSchema) id: UserAccountId,
    @CurrentUserId() currentUserId: UserId,
  ): Promise<UnlinkCurrentUserAccountResult> {
    await this.unlinkUserAccountUseCase.execute({ userId: currentUserId, accountId: id });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async updateUserProfile(
    @Args('input', UpdateUserProfileInputSchema) input: UpdateUserProfileInput,
    @CurrentUserId() currentUserId: UserId,
    @Loader() currentUsersLoader: Loader<CurrentUsersById>,
  ): Promise<UpdateUserProfileResult> {
    await this.updateUserUseCase.execute({
      userId: currentUserId,
      updateUser: {
        firstname: input.firstname,
        lastname: input.lastname,
        birthday: input.birthday ? new Date(input.birthday) : undefined,
      },
    });

    const loadedUser = await currentUsersLoader.load(currentUserId);
    if (!loadedUser) {
      throw new Error('Failed to load user');
    }
    return loadedUser;
  }

  @Mutation()
  async setSignupSource(
    @Args('input', SetSignupSourceInputSchema) input: SetSignupSourceInput,
    @CurrentUserId() currentUserId: UserId,
    @Loader() currentUsersLoader: Loader<CurrentUsersById>,
  ): Promise<SetSignupSourceResult> {
    const source = toDomainSignupSource(input.source);
    await this.setSignupSourceUseCase.execute({
      userId: currentUserId,
      source,
      detail: source === SignupSource.OTHER ? input.detail?.trim() : undefined,
    });

    const loadedUser = await currentUsersLoader.load(currentUserId);
    if (!loadedUser) {
      throw new Error('Failed to load user');
    }
    return loadedUser;
  }

  @Mutation()
  @RateLimit('identityCheck')
  async changeUserPassword(
    @Args('input', ChangeUserPasswordInputSchema) input: ChangeUserPasswordInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<ChangeUserPasswordResult> {
    await this.updateUserPasswordUseCase.execute({
      currentUser,
      oldPassword: input.oldPassword,
      newPassword: input.newPassword,
    });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async updateUserPictureFromAccount(
    @Args('input', UpdateUserPictureFromAccountInputSchema) input: UpdateUserPictureFromAccountInput,
    @CurrentUserId() currentUserId: UserId,
  ): Promise<UpdateUserPictureFromAccountResult> {
    await this.updateUserPictureFromAccountUseCase.execute({
      userId: currentUserId,
      accountId: input.accountId,
    });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async removeUserPicture(@CurrentUser() currentUser: ICurrentUser): Promise<RemoveUserPictureResult> {
    await this.removeUserPictureUseCase.execute({ currentUser, userId: currentUser.id });
    return { __typename: 'VoidOutput', success: true };
  }

  @Query()
  async pendingEmailChange(@CurrentUser() currentUser: ICurrentUser): Promise<GetPendingEmailChangeResult | null> {
    const result = await this.getPendingEmailChangeUseCase.execute({ currentUser });

    if (!result) {
      return null;
    }

    const pendingEmailChange: PendingEmailChange = {
      __typename: 'PendingEmailChange',
      newEmail: result.newEmail,
      expiredAt: result.expiredAt,
    };

    return pendingEmailChange;
  }

  @Mutation()
  @RateLimit('emailCode')
  async verifyEmail(
    @Args('input', VerifyEmailInputSchema) input: VerifyEmailInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<VerifyEmailResult> {
    const { user } = await this.verifyEmailUseCase.execute({ currentUser, verificationCode: input.verificationCode });
    return userMapper.toGqlCurrentUser(user);
  }

  @Mutation()
  @RateLimit('emailCodeSent')
  async sendEmailVerification(@CurrentUser() currentUser: ICurrentUser): Promise<SendEmailVerificationResult> {
    await this.sendEmailVerificationUseCase.execute({ currentUser });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  @RateLimit('identityCheck')
  async requestEmailChange(
    @Args('input', RequestEmailChangeInputSchema) input: RequestEmailChangeInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<RequestEmailChangeResult> {
    await this.createEmailChangeVerificationUseCase.execute({
      currentUser,
      newEmail: input.newEmail,
      password: input.password ?? undefined,
      googleCode: input.googleCode ?? undefined,
    });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async cancelEmailChange(@CurrentUser() currentUser: ICurrentUser): Promise<CancelEmailChangeResult> {
    await this.cancelEmailChangeUseCase.execute({ currentUser });
    return { __typename: 'VoidOutput', success: true };
  }

  @Public()
  @Mutation()
  @RateLimit('emailLink')
  async confirmEmailChange(
    @Args('input', ConfirmEmailChangeInputSchema) input: ConfirmEmailChangeInput,
  ): Promise<ConfirmEmailChangeResult> {
    await this.confirmEmailChangeUseCase.execute({
      newEmail: input.newEmail,
      token: input.token,
    });
    return { __typename: 'VoidOutput', success: true };
  }

  @Public()
  @Mutation()
  @RateLimit('emailLink')
  async refuseEmailChange(
    @Args('input', RefuseEmailChangeInputSchema) input: RefuseEmailChangeInput,
  ): Promise<RefuseEmailChangeResult> {
    await this.refuseEmailChangeUseCase.execute({ token: input.token });
    return { __typename: 'VoidOutput', success: true };
  }

  @Public()
  @Mutation()
  @RateLimit('resetPasswordEmail')
  async sendResetPasswordEmail(
    @Args('input', SendResetPasswordEmailInputSchema) input: SendResetPasswordEmailInput,
  ): Promise<SendResetPasswordEmailResult> {
    await this.createPasswordVerificationUseCase.execute({ email: input.email });
    return { __typename: 'VoidOutput', success: true };
  }

  @Public()
  @Mutation()
  @RateLimit('emailLink')
  async resetPassword(
    @Args('input', ResetPasswordInputSchema) input: ResetPasswordInput,
  ): Promise<ResetPasswordResult> {
    await this.resetUserPasswordUseCase.execute({
      email: input.email,
      token: input.token,
      newPassword: input.newPassword,
    });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async revokeSession(
    @Args('input', RevokeSessionInputSchema) input: RevokeSessionInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<RevokeSessionResult> {
    await this.revokeUserSessionUseCase.execute({
      currentUser,
      sessionId: input.sessionId,
    });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  @RateLimit('identityCheck')
  async deleteAccount(
    @Args('input', DeleteAccountInputSchema) input: DeleteAccountInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<DeleteAccountResult> {
    await this.deleteOwnAccountUseCase.execute({
      currentUser,
      password: input.password ?? undefined,
      googleCode: input.googleCode ?? undefined,
    });
    return { __typename: 'VoidOutput', success: true };
  }
}
