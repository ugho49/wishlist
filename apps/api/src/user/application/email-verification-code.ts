import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { User } from '../domain/model/user.model';
import type { UserEmailVerificationRepository } from '../domain/repository/user-email-verification.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { DateTime } from 'luxon';

import { PasswordManager } from '../../auth/infrastructure/util/password-manager';
import { generateRandomCode } from '../../core/common/random-token';
import { EmailVerificationRequestedEvent } from '../domain/event/email-verification-requested.event';
import { UserEmailVerification } from '../domain/model/user-email-verification.model';

const CODE_LENGTH = 6;
const CODE_DURATION_IN_MINUTES = 60;

/** The code that proves the address of a new account. */
@Injectable()
export class EmailVerificationCode {
  constructor(
    private readonly emailVerificationRepository: UserEmailVerificationRepository,
    private readonly eventBus: EventPublisher,
  ) {}

  /** Saves a new code, the only one that works from then on. The email leaves with `send`, once it is committed. */
  async create(user: User, tx?: DrizzleTransaction): Promise<string> {
    const verificationCode = generateRandomCode(CODE_LENGTH);

    await this.emailVerificationRepository.save(
      new UserEmailVerification({
        userId: user.id,
        codeHash: await PasswordManager.hash(verificationCode),
        expiredAt: DateTime.now().plus({ minute: CODE_DURATION_IN_MINUTES }).toJSDate(),
      }),
      tx,
    );

    return verificationCode;
  }

  async send(user: User, verificationCode: string): Promise<void> {
    await this.eventBus.publish(
      new EmailVerificationRequestedEvent({ userId: user.id, email: user.email, verificationCode }),
    );
  }

  async isValid(user: User, verificationCode: string): Promise<boolean> {
    const verification = await this.emailVerificationRepository.findByUserId(user.id);
    if (!verification || verification.isExpired()) return false;

    return PasswordManager.verify({ hash: verification.codeHash, plainPassword: verificationCode });
  }
}
