import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { EmailChangedEvent } from '../../domain/event/email-changed.event';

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
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
  ) {}

  async execute(input: ConfirmEmailChangeInput): Promise<void> {
    this.logger.info('Confirm email change request received', { input });
    // Normalize email to lowercase
    const newEmail = input.newEmail.toLowerCase();

    // Find the verification by token and email
    const verification = await this.emailChangeVerificationRepository.findByTokenAndEmail(input.token, newEmail);

    if (!verification) {
      throw new BusinessRuleException('INVALID_VERIFICATION_LINK', 'This email change verification is not valid');
    }

    if (verification.isExpired()) {
      throw new BusinessRuleException('INVALID_VERIFICATION_LINK', 'This email change verification has expired');
    }

    // Check if the new email is still available
    const existingUser = await this.userRepository.findByEmail(newEmail);
    if (existingUser && existingUser.id !== verification.user.id) {
      throw new BusinessRuleException('EMAIL_ALREADY_TAKEN', 'This email is already in use by another user');
    }

    const oldEmail = verification.user.email;
    const updatedUser = verification.user.updateEmail(newEmail);
    const invalidatedVerification = verification.invalidate();

    this.logger.info('Updating user email and invalidating verification...', {
      userId: updatedUser.id,
      oldEmail,
      newEmail,
    });
    // Update user email and invalidate verification in a transaction
    await this.transactionManager.runInTransaction(async tx => {
      await this.userRepository.save(updatedUser, tx);
      await this.emailChangeVerificationRepository.save(invalidatedVerification, tx);
    });

    // Publish event to notify of email change
    await this.eventBus.publish(
      new EmailChangedEvent({
        userId: updatedUser.id,
        oldEmail,
        newEmail,
      }),
    );
  }
}
