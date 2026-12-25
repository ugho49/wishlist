import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { AccountEraser } from '../account-eraser';
import { IdentityConfirmation } from '../identity-confirmation';
import { DeleteOwnAccountUseCase } from './delete-own-account.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('DeleteOwnAccountUseCase', () => {
  const identityConfirmation = createMock<IdentityConfirmation>();
  const accountEraser = createMock<AccountEraser>();
  const useCase = new DeleteOwnAccountUseCase(identityConfirmation, accountEraser);

  beforeEach(() => {
    mock.clearAllMocks();
  });

  it('should delete the account once the user proved who they are', async () => {
    const user = new UserBuilder().build();

    await useCase.execute({ currentUser: toCurrentUser(user), password: 'Secret123!' });

    expect(identityConfirmation.confirmOrFail).toHaveBeenCalledWith(user.id, {
      password: 'Secret123!',
      googleCode: undefined,
    });
    expect(accountEraser.erase).toHaveBeenCalledWith(user.id);
  });

  it('should delete nothing when the identity is not confirmed', async () => {
    identityConfirmation.confirmOrFail.mockRejectedValueOnce(
      new BusinessRuleException('IDENTITY_NOT_CONFIRMED', 'The identity of the user is not confirmed'),
    );

    await expect(useCase.execute({ currentUser: toCurrentUser(new UserBuilder().build()) })).rejects.toMatchObject({
      code: 'IDENTITY_NOT_CONFIRMED',
    });
    expect(accountEraser.erase).not.toHaveBeenCalled();
  });

  it('should reject a super-admin', async () => {
    const superAdmin = new UserBuilder().asSuperAdmin().build();

    await expect(useCase.execute({ currentUser: toCurrentUser(superAdmin), password: 'Secret123!' })).rejects.toThrow(
      ForbiddenException,
    );
    expect(accountEraser.erase).not.toHaveBeenCalled();
  });
});
