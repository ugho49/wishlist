import type { SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../../secret-santa/domain/repository/secret-santa-user.repository';
import type { UserRepository } from '../../domain/repository/user.repository';

import { type ICurrentUser, type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';
import { sortBy } from 'lodash';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';

export type DeleteUserInput = {
  currentUser: ICurrentUser;
  userId: UserId;
};

@Injectable()
export class DeleteUserUseCase {
  private readonly logger = getLogger(DeleteUserUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: DeleteUserInput): Promise<void> {
    this.logger.info('Delete user request received', { input });
    const { userId, currentUser } = input;

    if (userId === currentUser.id) {
      throw new ForbiddenException('You cannot delete yourself');
    }

    const userToDelete = await this.userRepository.findByIdOrFail(userId);

    const canDeleteUser = (currentUser.isSuperAdmin && !userToDelete.isSuperAdmin()) || !userToDelete.isAdmin();

    if (!canDeleteUser) {
      throw new ForbiddenException('You cannot delete this user');
    }

    const participations = await this.secretSantaUserRepository.findByUserId(userId);

    await this.transactionManager.runInTransaction(async tx => {
      // A secret santa participation references the user's attendee without cascade: leave the secret
      // santas that are not drawn yet, refuse when a draw is running (removing someone breaks the chain).
      // Always locked in the same order, so that two deletions never wait for each other.
      for (const participation of sortBy(participations, 'secretSantaId')) {
        const secretSanta = await this.secretSantaRepository.lockByIdOrFail(participation.secretSantaId, tx);

        if (secretSanta.isStarted()) {
          throw new BusinessRuleException(
            'USER_IN_STARTED_SECRET_SANTA',
            'This user takes part in a secret santa whose draw has started: cancel the draw before deleting the user',
          );
        }

        this.logger.info('Removing user from secret santa...', {
          userId,
          secretSantaId: participation.secretSantaId,
          secretSantaUserId: participation.id,
        });
        await this.secretSantaUserRepository.delete(participation, tx);
      }

      this.logger.info('Deleting user...', { userId });
      await this.userRepository.delete(userId, tx);
    });
  }
}
