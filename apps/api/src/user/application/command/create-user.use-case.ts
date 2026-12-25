import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserAccountRepository } from '../../domain/repository/user-account.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { PasswordManager } from '../../../auth/infrastructure/util/password-manager';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { User } from '../../domain/model/user.model';
import { UserAccount } from '../../domain/model/user-account.model';
import { EmailVerificationCode } from '../email-verification-code';

export type CreateUserInput = {
  newUser: {
    firstname: string;
    lastname: string;
    email: string;
    password: string;
    birthday?: Date;
  };
};

export type CreateUserOutput = {
  user: User;
};

@Injectable()
export class CreateUserUseCase {
  private readonly logger = getLogger(CreateUserUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly userAccountRepository: UserAccountRepository,
    private readonly transactionManager: TransactionManager,
    private readonly emailVerificationCode: EmailVerificationCode,
  ) {}

  async execute(input: CreateUserInput): Promise<CreateUserOutput> {
    this.logger.info('Create user request received', {
      payload: {
        newUser: {
          ...input.newUser,
          password: '********',
        },
      },
    });

    const { newUser } = input;

    if (await this.userRepository.findByEmail(newUser.email)) {
      throw new BusinessRuleException('EMAIL_ALREADY_TAKEN', 'User email already taken');
    }

    const user = User.create({
      id: this.userRepository.newId(),
      email: newUser.email,
      firstName: newUser.firstname,
      lastName: newUser.lastname,
      birthday: newUser.birthday,
    });

    const passwordAccount = UserAccount.createPasswordAccount({
      id: this.userAccountRepository.newId(),
      userId: user.id,
      email: user.email,
      passwordHash: await PasswordManager.hash(newUser.password),
    });

    this.logger.info('Creating user...', { userId: user.id });
    const verificationCode = await this.transactionManager.runInTransaction(async tx => {
      await this.userRepository.save(user, tx);
      await this.userAccountRepository.save(passwordAccount, tx);
      return this.emailVerificationCode.create(user, tx);
    });

    // The invitations sent to this address wait for the code: anyone can sign up with the address of somebody else
    await this.emailVerificationCode.send(user, verificationCode);

    return { user };
  }
}
