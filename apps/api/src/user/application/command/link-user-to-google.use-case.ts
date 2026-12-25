import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserAccountRepository } from '../../domain/repository/user-account.repository';

import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { BadRequestException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { GoogleAuthService } from '../../../auth/infrastructure/social/google-auth.service';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';
import { UserAccount } from '../../domain/model/user-account.model';
import { UserAccountProvider } from '../../domain/user-account-provider.enum';
import { EmailOwnership } from '../email-ownership';

export type LinkUserToGoogleInput = {
  code: string;
  userId: UserId;
};

export type LinkUserToGoogleOutput = {
  userAccount: UserAccount;
};

@Injectable()
export class LinkUserToGoogleUseCase {
  private readonly logger = getLogger(LinkUserToGoogleUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly userAccountRepository: UserAccountRepository,
    private readonly googleAuthService: GoogleAuthService,
    private readonly emailOwnership: EmailOwnership,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
  ) {}

  async execute(input: LinkUserToGoogleInput): Promise<LinkUserToGoogleOutput> {
    const { code, userId } = input;
    this.logger.info('Link user to Google request received', { userId });

    let user = await this.userRepository.findByIdOrFail(userId);
    const accounts = await this.userAccountRepository.findByUserId(userId);
    const googleAccount = accounts.find(item => item.provider === UserAccountProvider.GOOGLE);

    if (googleAccount) {
      throw new BusinessRuleException('GOOGLE_ACCOUNT_ALREADY_LINKED', 'User already linked to a Google Account');
    }

    const payload = await this.googleAuthService.getGoogleAccountFromCode(code);

    const existingAccount = await this.userAccountRepository.findByProviderAccountId(
      payload.sub,
      UserAccountProvider.GOOGLE,
    );

    if (existingAccount) {
      throw new BusinessRuleException(
        'GOOGLE_ACCOUNT_ALREADY_LINKED',
        'This Google Account is already linked to another user',
      );
    }

    if (!payload.email_verified) {
      throw new BusinessRuleException('GOOGLE_EMAIL_NOT_VERIFIED', 'Email must be verified');
    }

    if (!payload.email) {
      throw new BadRequestException('Email is not given by Google');
    }

    // The same address proves that it is theirs. Another one would keep a way in to an account that may not be theirs.
    const provesEmail = !user.isEmailVerified() && payload.email.toLowerCase() === user.email;

    if (!user.isEmailVerified() && !provesEmail) {
      throw new BusinessRuleException('EMAIL_NOT_VERIFIED', 'The email of the user must be verified first');
    }

    const account = UserAccount.createSocialAccount({
      id: this.userAccountRepository.newId(),
      userId: user.id,
      email: payload.email,
      provider: UserAccountProvider.GOOGLE,
      providerAccountId: payload.sub,
      pictureUrl: payload.picture,
    });

    if (user.pictureUrl === undefined && payload.picture !== undefined) {
      this.logger.info('Updating user picture from Google', { userId, picture: payload.picture });
      user = user.updatePicture(payload.picture);
    }

    this.logger.info('Saving user and account...', { userId });
    await this.transactionManager.runInTransaction(async tx => {
      if (provesEmail) {
        await this.emailOwnership.confirm(user, tx);
      } else {
        await this.userRepository.save(user, tx);
      }
      await this.userAccountRepository.save(account, tx);
    });

    if (provesEmail) {
      await this.eventBus.publish(new UserEmailVerifiedEvent({ userId, email: user.email }));
    }

    return { userAccount: account };
  }
}
