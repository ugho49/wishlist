import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserAccountRepository } from '../../domain/repository/user-account.repository';
import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';
import type { UserPasswordVerificationRepository } from '../../domain/repository/user-password-verification.repository';
import type { UserSessionRepository } from '../../domain/repository/user-session.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { getLogger } from '@znight/observability';

import { PasswordManager } from '../../../auth/infrastructure/util/password-manager';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';
import { UserAccount } from '../../domain/model/user-account.model';
import { UserAccountProvider } from '../../domain/user-account-provider.enum';
import { EmailOwnership } from '../email-ownership';

export type ResetUserPasswordInput = {
  email: string;
  token: string;
  newPassword: string;
};

@Injectable()
export class ResetUserPasswordUseCase {
  private readonly logger = getLogger(ResetUserPasswordUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly userAccountRepository: UserAccountRepository,
    private readonly passwordVerificationRepository: UserPasswordVerificationRepository,
    private readonly sessionRepository: UserSessionRepository,
    private readonly emailChangeVerificationRepository: UserEmailChangeVerificationRepository,
    private readonly emailOwnership: EmailOwnership,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
  ) {}

  async execute(input: ResetUserPasswordInput): Promise<void> {
    this.logger.info('Reset user password request received');
    const user = await this.userRepository.findByEmail(input.email);
    const passwordVerifications = user ? await this.passwordVerificationRepository.findByUserId(user.id) : [];
    const passwordVerification = passwordVerifications.find(verification => verification.matches(input.token));

    // One answer whatever is wrong, so that nobody learns whether the email has an account
    if (!user || !passwordVerification || passwordVerification.isExpired()) {
      throw new BusinessRuleException('INVALID_VERIFICATION_LINK', 'This reset code is not valid');
    }

    const passwordHash = await PasswordManager.hash(input.newPassword);
    const existingPasswordAccount = await this.userAccountRepository.findByUserIdAndProvider(
      user.id,
      UserAccountProvider.PASSWORD,
    );
    const passwordAccount = existingPasswordAccount
      ? existingPasswordAccount.updatePasswordHash(passwordHash)
      : UserAccount.createPasswordAccount({
          id: this.userAccountRepository.newId(),
          userId: user.id,
          email: user.email,
          passwordHash,
        });

    this.logger.info('Saving password account and deleting password verifications...', { userId: user.id });
    await this.transactionManager.runInTransaction(async tx => {
      // The code was sent to the address of the account, whose owner may not be the one who signed up with it
      if (!user.isEmailVerified()) {
        await this.emailOwnership.evictUnverifiedHolder(user.id, tx);
        await this.emailOwnership.confirm(user, tx);
      }
      await this.userAccountRepository.save(passwordAccount, tx);
      await this.passwordVerificationRepository.deleteByUserId(user.id, tx);
      // Asked by whoever knew the former password
      await this.emailChangeVerificationRepository.invalidateByUserId(user.id, tx);
      await this.sessionRepository.revokeAllByUserId(user.id, { tx });
    });

    if (!user.isEmailVerified()) {
      await this.eventBus.publish(new UserEmailVerifiedEvent({ userId: user.id, email: user.email }));
    }
  }
}
