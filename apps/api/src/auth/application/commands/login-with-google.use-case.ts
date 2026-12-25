import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { UserSessionRepository } from '../../../user/domain/repository/user-session.repository';
import type { AccessTokenSigner } from '../access-token.signer';
import type { GoogleAccount, GoogleAccountProvider } from '../google-account.provider';
import type { LoginOutput } from '../login.types';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { UnauthorizedException } from '@znight/http';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { rateLimitRules } from '../../../core/rate-limit/rate-limit.policies';
import { EmailOwnership } from '../../../user/application/email-ownership';
import { UserEmailVerifiedEvent } from '../../../user/domain/event/user-email-verified.event';
import { User } from '../../../user/domain/model/user.model';
import { UserAccount } from '../../../user/domain/model/user-account.model';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { type UserAccountRepository } from '../../../user/domain/repository/user-account.repository';
import { UserAccountProvider } from '../../../user/domain/user-account-provider.enum';
import { AuthConfig } from '../auth.config';
import { CommonLoginUseCase } from './common-login.use-case';

export type LoginWithGoogleInput = {
  code: string;
  ip?: string;
  userAgent?: string;
  createUserIfNotExists: boolean;
};

@Injectable()
export class LoginWithGoogleUseCase extends CommonLoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly userAccountRepository: UserAccountRepository,
    sessionRepository: UserSessionRepository,
    config: AuthConfig,
    private readonly googleAccountProvider: GoogleAccountProvider,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
    accessTokenSigner: AccessTokenSigner,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
    private readonly emailOwnership: EmailOwnership,
  ) {
    super({
      accessTokenSigner,
      loggerName: LoginWithGoogleUseCase.name,
      sessionRepository,
      refreshTokenDuration: config.refreshTokenDuration,
    });
  }

  async execute(command: LoginWithGoogleInput): Promise<LoginOutput> {
    const { code, ip, userAgent, createUserIfNotExists } = command;
    this.logger.info('Login with Google request received');
    const googleAccount = await this.googleAccountProvider.getAccountFromCode(code);

    if (!googleAccount.email) {
      throw new BusinessRuleException('GOOGLE_PROFILE_INCOMPLETE', 'Email is not given by Google');
    }

    if (!googleAccount.isEmailVerified) {
      throw new BusinessRuleException('GOOGLE_EMAIL_NOT_VERIFIED', 'Email must be verified');
    }

    const userAccount = await this.userAccountRepository.findByProviderAccountId(
      googleAccount.id,
      UserAccountProvider.GOOGLE,
    );

    if (userAccount) {
      return this.loginWithGoogleAndUpdate({ googleAccount, ip, userAgent, userAccount });
    }

    const user = await this.userRepository.findByEmail(googleAccount.email);

    if (user) {
      return this.linkUserToGoogleAndLogin({ googleAccount, ip, userAgent, user });
    }

    if (!createUserIfNotExists) {
      throw new BusinessRuleException('GOOGLE_ACCOUNT_UNKNOWN', 'No account for this Google account');
    }

    return this.createUserWithGoogleAndLogin({ googleAccount, ip, userAgent });
  }

  private async loginWithGoogleAndUpdate(params: {
    userAccount: UserAccount;
    googleAccount: GoogleAccount;
    ip?: string;
    userAgent?: string;
  }): Promise<LoginOutput> {
    this.logger.info('Login with Google and update...');
    const { userAccount, googleAccount, ip, userAgent } = params;
    const user = await this.userRepository.findByIdOrFail(userAccount.userId);

    this.checkUserIsEnabled(user);

    let updatedUserAccount = userAccount.updateEmail(googleAccount.email!);
    let updatedUser = user;

    if (user.pictureUrl === userAccount.pictureUrl && googleAccount.pictureUrl !== userAccount.pictureUrl) {
      updatedUser = updatedUser.updatePicture(googleAccount.pictureUrl);
      updatedUserAccount = updatedUserAccount.updatePictureUrl(googleAccount.pictureUrl);
    }

    await this.transactionManager.runInTransaction(async tx => {
      await this.userAccountRepository.save(updatedUserAccount, tx);
      if (updatedUser !== user) {
        await this.userRepository.save(updatedUser, tx);
      }
    });

    const tokens = await this.issueTokens({ user: updatedUser, ip, userAgent });
    return tokens;
  }

  private async createUserWithGoogleAndLogin(params: {
    googleAccount: GoogleAccount;
    ip?: string;
    userAgent?: string;
  }): Promise<LoginOutput> {
    const { googleAccount, ip, userAgent } = params;
    this.logger.info('Creating user with Google and login...', { ip });

    if (!googleAccount.firstName) {
      throw new BusinessRuleException('GOOGLE_PROFILE_INCOMPLETE', 'Given name is not given by Google');
    }

    if (!googleAccount.lastName) {
      throw new BusinessRuleException('GOOGLE_PROFILE_INCOMPLETE', 'Family name is not given by Google');
    }

    // Only a creation counts (a login of a known Google account is free), on the sign-up counter
    await this.rateLimiter.consume(rateLimitRules('signUp', this.rateLimitConfig, { ip }));

    const user = User.create({
      id: this.userRepository.newId(),
      email: googleAccount.email!,
      isEmailVerified: true,
      firstName: googleAccount.firstName,
      lastName: googleAccount.lastName,
      pictureUrl: googleAccount.pictureUrl,
    });

    const userAccount = UserAccount.createSocialAccount({
      id: this.userAccountRepository.newId(),
      userId: user.id,
      email: googleAccount.email!,
      provider: UserAccountProvider.GOOGLE,
      providerAccountId: googleAccount.id,
      pictureUrl: googleAccount.pictureUrl,
    });

    await this.transactionManager.runInTransaction(async tx => {
      await this.emailOwnership.confirm(user, tx);
      await this.userAccountRepository.save(userAccount, tx);
    });

    await this.eventBus.publish(new UserEmailVerifiedEvent({ userId: user.id, email: user.email }));

    const tokens = await this.issueTokens({ user, ip, userAgent });
    return { ...tokens, newUserCreated: true };
  }

  private async linkUserToGoogleAndLogin(params: {
    user: User;
    googleAccount: GoogleAccount;
    ip?: string;
    userAgent?: string;
  }): Promise<LoginOutput> {
    const { user, googleAccount, ip, userAgent } = params;
    this.logger.info('Linking user to Google and login...', { userId: user.id, ip });

    this.checkUserIsEnabled(user);

    const userAccount = UserAccount.createSocialAccount({
      id: this.userAccountRepository.newId(),
      userId: user.id,
      email: googleAccount.email!,
      provider: UserAccountProvider.GOOGLE,
      providerAccountId: googleAccount.id,
      pictureUrl: googleAccount.pictureUrl,
    });

    let updatedUser = user;

    if (user.pictureUrl === undefined) {
      updatedUser = user.updatePicture(googleAccount.pictureUrl);
    }

    await this.transactionManager.runInTransaction(async tx => {
      // Google knows the owner of the address, nothing says that they are the one who signed up with it
      if (!user.isEmailVerified()) {
        await this.emailOwnership.evictUnverifiedHolder(user.id, tx);
        updatedUser = await this.emailOwnership.confirm(updatedUser, tx);
      } else if (updatedUser !== user) {
        await this.userRepository.save(updatedUser, tx);
      }
      await this.userAccountRepository.save(userAccount, tx);
    });

    if (!user.isEmailVerified()) {
      await this.eventBus.publish(new UserEmailVerifiedEvent({ userId: user.id, email: user.email }));
    }

    const tokens = await this.issueTokens({ user: updatedUser, ip, userAgent });
    return { ...tokens, linkedToExistingUser: true };
  }

  private checkUserIsEnabled(user: User) {
    if (!user.isEnabled) {
      throw new UnauthorizedException('User is disabled');
    }
  }
}
