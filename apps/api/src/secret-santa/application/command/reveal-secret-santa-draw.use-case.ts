import type { EventId, ICurrentUser } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';

export type RevealSecretSantaDrawInput = {
  currentUser: ICurrentUser;
  eventId: EventId;
};

@Injectable()
export class RevealSecretSantaDrawUseCase {
  private readonly logger = getLogger(RevealSecretSantaDrawUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: RevealSecretSantaDrawInput): Promise<void> {
    this.logger.info('Reveal secret santa draw request received', {
      eventId: input.eventId,
      userId: input.currentUser.id,
    });

    const participant = await this.secretSantaUserRepository.findParticipantForEvent({
      eventId: input.eventId,
      userId: input.currentUser.id,
    });

    if (!participant) throw new NotFoundException('Secret santa draw not found');

    await this.transactionManager.runInTransaction(async tx => {
      // Read again once locked: saving a draw cancelled meanwhile would bring it back
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(participant.secretSantaId, tx);
      const current = secretSanta.users.find(user => user.id === participant.id);

      if (!current?.hasDrawnUser()) {
        throw new NotFoundException('Secret santa draw not found');
      }

      const revealed = current.revealDraw();

      if (revealed === current) return;

      await this.secretSantaUserRepository.saveAll([revealed], tx);
    });
  }
}
