import type { UserId } from '@wishlist/common';
import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserAccountRepository } from '../../domain/repository/user-account.repository';

import { uuid } from '@wishlist/common';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { User } from '../../domain/model/user.model';
import { UserAccount } from '../../domain/model/user-account.model';
import { UserAccountProvider } from '../../domain/user-account-provider.enum';
import { EmailVerificationCode } from '../email-verification-code';
import { CreateUserUseCase } from './create-user.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('CreateUserUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const userAccountRepository = createMock<UserAccountRepository>();
  const transactionManager = createMock<TransactionManager>();
  const emailVerificationCode = createMock<EmailVerificationCode>();

  let useCase: CreateUserUseCase;
  let userId: UserId;

  beforeEach(() => {
    mock.clearAllMocks();

    userId = uuid() as UserId;
    userRepository.newId.mockReturnValue(userId);
    userRepository.findByEmail.mockResolvedValue(undefined);
    userAccountRepository.newId.mockReturnValue(uuid() as never);
    transactionManager.runInTransaction.mockImplementation(async callback => callback(undefined as never));

    emailVerificationCode.create.mockResolvedValue('204817');

    useCase = new CreateUserUseCase(userRepository, userAccountRepository, transactionManager, emailVerificationCode);
  });

  it('should reject when the email is already taken', async () => {
    userRepository.findByEmail.mockResolvedValueOnce(new UserBuilder().withEmail('taken@test.fr').build());

    const execution = useCase.execute({
      newUser: {
        firstname: 'Jean',
        lastname: 'Dupont',
        email: 'taken@test.fr',
        password: 'Secret123!',
      },
    });

    await expect(execution).rejects.toThrow(BusinessRuleException);
    await expect(execution).rejects.toMatchObject({ code: 'EMAIL_ALREADY_TAKEN' });
    expect(userRepository.save).not.toHaveBeenCalled();
    expect(userAccountRepository.save).not.toHaveBeenCalled();
    expect(emailVerificationCode.send).not.toHaveBeenCalled();
  });

  it('should create the user, persist a password account and send the code that proves the address', async () => {
    const { user } = await useCase.execute({
      newUser: {
        firstname: 'Jean',
        lastname: 'Dupont',
        email: 'jean@test.fr',
        password: 'Secret123!',
        birthday: new Date('1990-01-01'),
      },
    });

    expect(user).toBeInstanceOf(User);
    expect(user.id).toBe(userId);
    expect(user.email).toBe('jean@test.fr');
    expect(user.firstName).toBe('Jean');
    expect(user.lastName).toBe('Dupont');
    expect(userRepository.save).toHaveBeenCalledWith(user, undefined);
    expect(userAccountRepository.save).toHaveBeenCalledTimes(1);
    const savedAccount = userAccountRepository.save.mock.calls[0]?.[0];
    expect(savedAccount).toBeInstanceOf(UserAccount);
    expect(savedAccount?.provider).toBe(UserAccountProvider.PASSWORD);
    expect(savedAccount?.email).toBe('jean@test.fr');
    expect(savedAccount?.passwordHash).toBeDefined();
    expect(user.isEmailVerified()).toBe(false);
    expect(emailVerificationCode.send).toHaveBeenCalledExactlyOnceWith(user, '204817');
  });
});
