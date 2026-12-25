import type { AttendeeId, ICurrentUser, SecretSantaId } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { BadRequestException, ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { SecretSantaUser } from '../../domain/model/secret-santa-user.model';

export type AddSecretSantaUsersInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
  attendeeIds: AttendeeId[];
};

export type AddSecretSantaUsersResult = {
  users: SecretSantaUser[];
};

@Injectable()
export class AddSecretSantaUsersUseCase {
  private readonly logger = getLogger(AddSecretSantaUsersUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly eventRepository: EventRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  execute(command: AddSecretSantaUsersInput): Promise<AddSecretSantaUsersResult> {
    this.logger.info('Add secret santa users request received', { command });
    return this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      if (!secretSanta.canBeModified()) {
        throw new BusinessRuleException('SECRET_SANTA_ALREADY_STARTED', 'Secret santa already started');
      }

      if (!secretSanta.canAddUsers(command.attendeeIds)) {
        throw new BadRequestException('One attendee is already in the secret santa');
      }

      for (const attendeeId of command.attendeeIds) {
        if (!event.attendees.some(a => a.id === attendeeId)) {
          throw new BadRequestException(`Attendee ${attendeeId} not found for event`);
        }
      }

      const users = command.attendeeIds.map(attendeeId =>
        SecretSantaUser.create({
          id: this.secretSantaUserRepository.newId(),
          secretSantaId: secretSanta.id,
          attendeeId,
        }),
      );

      this.logger.info('Creating secret santa users...', { secretSantaId: secretSanta.id, count: users.length });
      await this.secretSantaUserRepository.saveAll(users, tx);

      return { users };
    });
  }
}
