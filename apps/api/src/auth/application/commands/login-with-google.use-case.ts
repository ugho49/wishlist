import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { UserSessionRepository } from '../../../user/domain/repository/user-session.repository';
import type { LoginOutput } from '../login.types';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { UnauthorizedException } from '@znight/http';
import { type TokenPayload } from 'google-auth-library';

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
import { AuthConfig } from '../../infrastructure/auth.config';
import { GoogleAuthService } from '../../infrastructure/social/google-auth.service';
import { TokenService } from '../../infrastructure/token.service';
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
    private readonly googleAuthService: GoogleAuthService,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
    tokenService: TokenService,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
    private readonly emailOwnership: EmailOwnership,
  ) {
    super({
      tokenService,
      loggerName: LoginWithGoogleUseCase.name,
      sessionRepository,
      refreshTokenDuration: config.refreshTokenDuration,
    });
  }

  async execute(command: LoginWithGoogleInput): Promise<LoginOutput> {
    const { code, ip, userAgent, createUserIfNotExists } = command;
    this.logger.info('Login with Google request received');
    const payload = await this.googleAuthService.getGoogleAccountFromCode(code);

    if (!payload.email) {
      throw new BusinessRuleException('GOOGLE_PROFILE_INCOMPLETE', 'Email is not given by Google');
    }

    if (!payload.email_verified) {
      throw new BusinessRuleException('GOOGLE_EMAIL_NOT_VERIFIED', 'Email must be verified');
    }

    const userAccount = await this.userAccountRepository.findByProviderAccountId(
      payload.sub,
      UserAccountProvider.GOOGLE,
    );

    if (userAccount) {
      return this.loginWithGoogleAndUpdate({ payload, ip, userAgent, userAccount });
    }

    const user = await this.userRepository.findByEmail(payload.email);

    if (user) {
      return this.linkUserToGoogleAndLogin({ payload, ip, userAgent, user });
    }

    if (!createUserIfNotExists) {
      throw new BusinessRuleException('GOOGLE_ACCOUNT_UNKNOWN', 'No account for this Google account');
    }

    return this.createUserWithGoogleAndLogin({ payload, ip, userAgent });
  }

  private async loginWithGoogleAndUpdate(params: {
    userAccount: UserAccount;
    payload: TokenPayload;
    ip?: string;
    userAgent?: string;
  }): Promise<LoginOutput> {
    this.logger.info('Login with Google and update...');
    const { userAccount, payload, ip, userAgent } = params;
    const user = await this.userRepository.findByIdOrFail(userAccount.userId);

    this.checkUserIsEnabled(user);

    let updatedUserAccount = userAccount.updateEmail(payload.email!);
    let updatedUser = user;

    if (user.pictureUrl === userAccount.pictureUrl && payload.picture !== userAccount.pictureUrl) {
      updatedUser = updatedUser.updatePicture(payload.picture);
      updatedUserAccount = updatedUserAccount.updatePictureUrl(payload.picture);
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
    payload: TokenPayload;
    ip?: string;
    userAgent?: string;
  }): Promise<LoginOutput> {
    const { payload, ip, userAgent } = params;
    this.logger.info('Creating user with Google and login...', { ip });

    if (!payload.given_name) {
      throw new BusinessRuleException('GOOGLE_PROFILE_INCOMPLETE', 'Given name is not given by Google');
    }

    if (!payload.family_name) {
      throw new BusinessRuleException('GOOGLE_PROFILE_INCOMPLETE', 'Family name is not given by Google');
    }

    // Only a creation counts (a login of a known Google account is free), on the sign-up counter
    await this.rateLimiter.consume(rateLimitRules('signUp', this.rateLimitConfig, { ip }));

    const user = User.create({
      id: this.userRepository.newId(),
      email: payload.email!,
      isEmailVerified: true,
      firstName: payload.given_name,
      lastName: payload.family_name,
      pictureUrl: payload.picture,
    });

    const userAccount = UserAccount.createSocialAccount({
      id: this.userAccountRepository.newId(),
      userId: user.id,
      email: payload.email!,
      provider: UserAccountProvider.GOOGLE,
      providerAccountId: payload.sub,
      pictureUrl: payload.picture,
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
    payload: TokenPayload;
    ip?: string;
    userAgent?: string;
  }): Promise<LoginOutput> {
    const { user, payload, ip, userAgent } = params;
    this.logger.info('Linking user to Google and login...', { userId: user.id, ip });

    this.checkUserIsEnabled(user);

    const userAccount = UserAccount.createSocialAccount({
      id: this.userAccountRepository.newId(),
      userId: user.id,
      email: payload.email!,
      provider: UserAccountProvider.GOOGLE,
      providerAccountId: payload.sub,
      pictureUrl: payload.picture,
    });

    let updatedUser = user;

    if (user.pictureUrl === undefined) {
      updatedUser = user.updatePicture(payload.picture);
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
