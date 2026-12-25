import type { EventId, ICurrentUser } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { assertRegularEvent } from '../../../event/application/regular-event';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { SecretSanta } from '../../domain/model/secret-santa.model';

export type CreateSecretSantaInput = {
  currentUser: ICurrentUser;
  eventId: EventId;
  description?: string;
  budget?: number;
};

export type CreateSecretSantaResult = {
  secretSanta: SecretSanta;
};

@Injectable()
export class CreateSecretSantaUseCase {
  private readonly logger = getLogger(CreateSecretSantaUseCase.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  execute(command: CreateSecretSantaInput): Promise<CreateSecretSantaResult> {
    this.logger.info('Create secret santa request received', { command });
    return this.transactionManager.runInTransaction(async tx => {
      // Two organizers may create it at once: the second one waits here, and is told that it exists
      const event = await this.eventRepository.lockByIdOrFail(command.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      assertRegularEvent(event);

      if (await this.secretSantaRepository.existsForEvent(event.id, tx)) {
        throw new BusinessRuleException('SECRET_SANTA_ALREADY_EXISTS', 'Secret santa already exists for event');
      }

      const secretSanta = SecretSanta.create({
        id: this.secretSantaRepository.newId(),
        eventId: event.id,
        budget: command.budget,
        description: command.description,
      });

      this.logger.info('Saving secret santa...', { secretSantaId: secretSanta.id });
      await this.secretSantaRepository.save(secretSanta, tx);

      return { secretSanta };
    });
  }
}
