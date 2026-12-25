import type { ICurrentUser, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { BadRequestException, ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';

export type UpdateSecretSantaUserInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
  secretSantaUserId: SecretSantaUserId;
  exclusions: SecretSantaUserId[];
};

@Injectable()
export class UpdateSecretSantaUserUseCase {
  private readonly logger = getLogger(UpdateSecretSantaUserUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly eventRepository: EventRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: UpdateSecretSantaUserInput): Promise<void> {
    this.logger.info('Update secret santa user request received', { command });
    await this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      if (!secretSanta.canBeModified()) {
        throw new BusinessRuleException('SECRET_SANTA_ALREADY_STARTED', 'Secret santa already started');
      }

      if (command.exclusions.includes(command.secretSantaUserId)) {
        throw new BadRequestException('Secret santa user cannot exclude himself');
      }

      const updatedSecretSanta = secretSanta.updateUserExclusions(command.secretSantaUserId, command.exclusions);
      this.logger.info('Saving secret santa users...', { secretSantaId: secretSanta.id, updatedSecretSanta });
      await this.secretSantaUserRepository.saveAll(updatedSecretSanta, tx);
    });
  }
}
