import type { UserAccountRepository } from '../../domain/repository/user-account.repository';

import { NotFoundException } from '@znight/http';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { UserAccountBuilder } from '../../../../test-utils/builders/user-account.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../domain/model/user.model';
import { UserAccount } from '../../domain/model/user-account.model';
import { UnlinkUserAccountUseCase } from './unlink-user-account.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('UnlinkUserAccountUseCase', () => {
  const userAccountRepository = createMock<UserAccountRepository>();

  let useCase: UnlinkUserAccountUseCase;
  let user: User;
  let account: UserAccount;
  let passwordAccount: UserAccount;

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    account = new UserAccountBuilder().withUser(user).withGoogle('google-123').build();
    passwordAccount = new UserAccountBuilder().buildPassword(user, 'hash');
    userAccountRepository.findByUserId.mockResolvedValue([passwordAccount, account]);

    useCase = new UnlinkUserAccountUseCase(userAccountRepository);
  });

  it('should reject when the account id does not exist', async () => {
    await expect(
      useCase.execute({ userId: user.id, accountId: new UserAccountBuilder().withUser(user).build().id }),
    ).rejects.toThrow(NotFoundException);
    expect(userAccountRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject when unlinking a password account', async () => {
    await expect(useCase.execute({ userId: user.id, accountId: passwordAccount.id })).rejects.toMatchObject({
      code: 'PASSWORD_CANNOT_BE_UNLINKED',
    });
    expect(userAccountRepository.delete).not.toHaveBeenCalled();
  });

  it('should keep the only account that signs the user in', async () => {
    userAccountRepository.findByUserId.mockResolvedValueOnce([account]);

    await expect(useCase.execute({ userId: user.id, accountId: account.id })).rejects.toMatchObject({
      code: 'ONLY_WAY_TO_SIGN_IN',
    });
    expect(userAccountRepository.delete).not.toHaveBeenCalled();
  });

  it('should delete the social account', async () => {
    await useCase.execute({ userId: user.id, accountId: account.id });

    expect(userAccountRepository.delete).toHaveBeenCalledWith(account.id);
  });
});
