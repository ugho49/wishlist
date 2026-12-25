import type { ICurrentUser, SecretSantaId } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';

export type SetSecretSantaJoinLinkInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
  isOpen: boolean;
};

/** Opens or closes the link that lets anyone holding it take part in a standalone Secret Santa. */
@Injectable()
export class SetSecretSantaJoinLinkUseCase {
  private readonly logger = getLogger(SetSecretSantaJoinLinkUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly eventRepository: EventRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: SetSecretSantaJoinLinkInput): Promise<void> {
    this.logger.info('Set secret santa join link request received', { command });
    await this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      if (!event.isStandaloneSecretSanta()) {
        throw new ForbiddenException(
          'The participants of this secret santa are picked among the attendees of its event',
        );
      }

      if (!secretSanta.canBeModified()) {
        throw new BusinessRuleException('SECRET_SANTA_ALREADY_STARTED', 'Secret santa already started');
      }

      // Asked twice, an open link stays the same: it may have been sent in between
      if (Boolean(secretSanta.shareToken) === command.isOpen) return;

      await this.secretSantaRepository.save(
        command.isOpen ? secretSanta.openJoinLink() : secretSanta.closeJoinLink(),
        tx,
      );
    });
  }
}
