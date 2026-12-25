import type { ICurrentUser } from '@wishlist/common';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { AccountEraser } from '../account-eraser';
import { IdentityConfirmation, type IdentityProof } from '../identity-confirmation';

export type DeleteOwnAccountInput = IdentityProof & {
  currentUser: ICurrentUser;
};

/** Final, and at once: nothing is kept to bring the account back. */
@Injectable()
export class DeleteOwnAccountUseCase {
  private readonly logger = getLogger(DeleteOwnAccountUseCase.name);

  constructor(
    private readonly identityConfirmation: IdentityConfirmation,
    private readonly accountEraser: AccountEraser,
  ) {}

  async execute(input: DeleteOwnAccountInput): Promise<void> {
    const { currentUser, password, googleCode } = input;
    this.logger.info('Delete own account request received', { userId: currentUser.id });

    if (currentUser.isSuperAdmin) {
      throw new ForbiddenException('A super-admin cannot delete their own account: the app would lose its owner');
    }

    await this.identityConfirmation.confirmOrFail(currentUser.id, { password, googleCode });
    await this.accountEraser.erase(currentUser.id);
  }
}
