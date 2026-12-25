import type { UserRepository } from '../../domain/repository/user.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { EmailVerificationCode } from '../email-verification-code';

export type SendEmailVerificationInput = {
  currentUser: ICurrentUser;
};

@Injectable()
export class SendEmailVerificationUseCase {
  private readonly logger = getLogger(SendEmailVerificationUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly emailVerificationCode: EmailVerificationCode,
  ) {}

  async execute(input: SendEmailVerificationInput): Promise<void> {
    const user = await this.userRepository.findByIdOrFail(input.currentUser.id);
    if (user.isEmailVerified()) return;

    this.logger.info('Sending a new code to verify the email...', { userId: user.id });
    await this.emailVerificationCode.send(user, await this.emailVerificationCode.create(user));
  }
}
