import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserPasswordVerificationRepository } from '../../domain/repository/user-password-verification.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { getLogger } from '@znight/observability';
import { DateTime } from 'luxon';

import { generateRandomToken } from '../../../core/common/random-token';
import { PasswordResetRequestedEvent } from '../../domain/event/password-reset-requested.event';
import { UserPasswordVerification } from '../../domain/model/user-password-verification.model';
import { UserConfig } from '../../infrastructure/user.config';

export type CreatePasswordVerificationInput = {
  email: string;
};

@Injectable()
export class CreatePasswordVerificationUseCase {
  private readonly logger = getLogger(CreatePasswordVerificationUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly verificationEntityRepository: UserPasswordVerificationRepository,
    private readonly config: UserConfig,
    private readonly eventBus: EventPublisher,
  ) {}

  /**
   * Answers the same way whether the email has an account or not, so that the caller cannot learn
   * it: no error for an unknown email, nor for a reset already asked. Each email has its own link and
   * the previous ones work until they expire, whichever arrives first. The `resetPasswordEmail` rate
   * limit caps the emails one address can receive.
   */
  async execute(input: CreatePasswordVerificationInput): Promise<void> {
    this.logger.info('Create password verification request received');

    const user = await this.userRepository.findByEmail(input.email);

    if (!user) {
      this.logger.info('No account for this email, no reset password email sent');
      return;
    }

    const token = generateRandomToken(20);
    const passwordVerification = UserPasswordVerification.create({
      id: this.verificationEntityRepository.newId(),
      user,
      token,
      expiredAt: DateTime.now().plus({ minute: this.config.resetPasswordTokenDurationInMinutes }).toJSDate(),
    });

    this.logger.info('Saving password verification...', { userId: user.id });
    await this.verificationEntityRepository.save(passwordVerification);

    await this.eventBus.publish(new PasswordResetRequestedEvent({ email: user.email, token }));
  }
}
