import type { ICurrentUser, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { EventDeparture } from '../../../event/application/event-departure';
import { type EventRepository } from '../../../event/domain/repository/event.repository';

export type DeleteSecretSantaUserInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
  secretSantaUserId: SecretSantaUserId;
};

@Injectable()
export class DeleteSecretSantaUserUseCase {
  private readonly logger = getLogger(DeleteSecretSantaUserUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly eventRepository: EventRepository,
    private readonly eventDeparture: EventDeparture,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: DeleteSecretSantaUserInput): Promise<void> {
    this.logger.info('Delete secret santa user request received', { command });
    const deletedWishlistIds = await this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.lockByIdOrFail(secretSanta.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      if (secretSanta.isStarted()) {
        throw new BusinessRuleException('SECRET_SANTA_ALREADY_STARTED', 'Secret santa already started');
      }

      // The rights were checked on this Secret Santa: a participant of another one is none of its business.
      const participant = secretSanta.users.find(user => user.id === command.secretSantaUserId);
      if (!participant) throw new NotFoundException('Secret santa user not found');

      this.logger.info('Deleting secret santa user...', {
        secretSantaId: secretSanta.id,
        secretSantaUserId: command.secretSantaUserId,
      });
      const attendee = event.attendees.find(({ id }) => id === participant.attendeeId);

      if (!event.isStandaloneSecretSanta() || !attendee) {
        await this.secretSantaUserRepository.delete(participant, tx);
        return [];
      }

      if (attendee.isCreator()) {
        // The organizer stays, to run the draw
        await this.secretSantaUserRepository.delete(participant, tx);
      } else {
        // Someone who no longer takes part has nothing left to see
        await this.eventDeparture.leave(attendee, { event, secretSanta }, tx);
        // They may still hold the invitation link, which would bring them back
        if (secretSanta.shareToken) await this.secretSantaRepository.save(secretSanta.openJoinLink(), tx);
      }

      return attendee.user ? this.eventDeparture.takeListsOut({ event, ownerId: attendee.user.id }, tx) : [];
    });

    await this.eventDeparture.removeLogos(deletedWishlistIds);
  }
}
