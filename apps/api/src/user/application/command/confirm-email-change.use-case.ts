import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';
import type { UserSessionRepository } from '../../domain/repository/user-session.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { hashToken } from '../../../core/common/random-token';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { EmailChangedEvent } from '../../domain/event/email-changed.event';
import { EmailOwnership } from '../email-ownership';

export type ConfirmEmailChangeInput = {
  newEmail: string;
  token: string;
};

@Injectable()
export class ConfirmEmailChangeUseCase {
  private readonly logger = getLogger(ConfirmEmailChangeUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly emailChangeVerificationRepository: UserEmailChangeVerificationRepository,
    private readonly sessionRepository: UserSessionRepository,
    private readonly emailOwnership: EmailOwnership,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
  ) {}

  async execute(input: ConfirmEmailChangeInput): Promise<void> {
    this.logger.info('Confirm email change request received');
    // Normalize email to lowercase
    const newEmail = input.newEmail.toLowerCase();

    const change = await this.transactionManager.runInTransaction(async tx => {
      const verification = await this.emailChangeVerificationRepository.lockByTokenHashAndEmail(
        hashToken(input.token),
        newEmail,
        tx,
      );

      if (!verification || verification.isExpired()) {
        throw new BusinessRuleException('INVALID_VERIFICATION_LINK', 'This email change verification is not valid');
      }

      // Check if the new email is still available
      const existingUser = await this.userRepository.findByEmail(newEmail, tx);
      if (existingUser && existingUser.id !== verification.user.id) {
        throw new BusinessRuleException('EMAIL_ALREADY_TAKEN', 'This email is already in use by another user');
      }

      const userId = verification.user.id;
      this.logger.info('Updating user email, invalidating verification and closing the other sessions...', { userId });
      await this.emailOwnership.confirm(verification.user.updateEmail(newEmail), tx);
      await this.emailChangeVerificationRepository.save(verification.invalidate(), tx);
      await this.sessionRepository.revokeAllByUserId(userId, { exceptId: verification.requestedBySessionId, tx });

      return { userId, oldEmail: verification.user.email };
    });

    // Publish event to notify of email change
    await this.eventBus.publish(new EmailChangedEvent({ ...change, newEmail }));
  }
}
