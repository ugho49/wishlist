import type { ICurrentUser, SecretSantaId } from '@wishlist/common';
import type { WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { leaveSecretSanta } from '../standalone-secret-santa';

export type DeleteSecretSantaInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
};

@Injectable()
export class DeleteSecretSantaUseCase {
  private readonly logger = getLogger(DeleteSecretSantaUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly eventRepository: EventRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: DeleteSecretSantaInput): Promise<void> {
    this.logger.info('Delete secret santa request received', { command });
    await this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      if (secretSanta.isStarted()) {
        throw new BusinessRuleException(
          'SECRET_SANTA_ALREADY_STARTED',
          'Secret santa already started, it needs to be cancelled first',
        );
      }

      this.logger.info('Deleting secret santa...', { secretSantaId: secretSanta.id });
      if (!event.isStandaloneSecretSanta()) {
        await this.secretSantaRepository.delete(secretSanta.id, tx);
        return;
      }

      // Its event is only a container: nothing would show it anymore. The secret santa goes first, its participants
      // reference the attendees of the event.
      const wishlists = await this.wishlistRepository.findByEvent(event.id, tx);
      await leaveSecretSanta({ wishlists, eventId: event.id, wishlistRepository: this.wishlistRepository, tx });
      await this.secretSantaRepository.delete(secretSanta.id, tx);
      await this.eventRepository.delete(event.id, tx);
    });
  }
}
