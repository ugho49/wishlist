import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';

export type CancelEmailChangeInput = {
  currentUser: ICurrentUser;
};

@Injectable()
export class CancelEmailChangeUseCase {
  constructor(private readonly emailChangeVerificationRepository: UserEmailChangeVerificationRepository) {}

  async execute(input: CancelEmailChangeInput): Promise<void> {
    const verifications = await this.emailChangeVerificationRepository.findByUserId(input.currentUser.id);
    const activeVerifications = verifications.filter(verification => !verification.isExpired());

    // Confirmed or expired in the meantime: answering that it was cancelled would be wrong
    if (activeVerifications.length === 0) {
      throw new NotFoundException('No email change is pending');
    }

    await Promise.all(
      activeVerifications.map(verification => this.emailChangeVerificationRepository.save(verification.invalidate())),
    );
  }
}
