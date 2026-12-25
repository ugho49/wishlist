import type { ICurrentUser, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { type EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import { leaveSecretSanta } from '../standalone-secret-santa';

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
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: DeleteSecretSantaUserInput): Promise<void> {
    this.logger.info('Delete secret santa user request received', { command });
    await this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId, tx);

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
      const attendee = event.attendees.find(a => a.id === participant.attendeeId);

      const removedUserId = event.isStandaloneSecretSanta() ? attendee?.user?.id : undefined;
      const wishlists = removedUserId
        ? (await this.wishlistRepository.findByEvent(event.id, tx)).filter(wishlist => wishlist.isOwner(removedUserId))
        : [];

      await leaveSecretSanta({ wishlists, eventId: event.id, wishlistRepository: this.wishlistRepository, tx });
      await this.secretSantaUserRepository.delete({ id: participant.id, secretSantaId: secretSanta.id }, tx);
      // In a standalone Secret Santa, someone who no longer takes part has nothing left to see. The organizer stays.
      if (event.isStandaloneSecretSanta() && attendee && !attendee.isCreator()) {
        await this.attendeeRepository.delete(attendee.id, tx);
        // They may still hold the invitation link, which would bring them back
        if (secretSanta.shareToken) await this.secretSantaRepository.save(secretSanta.openJoinLink(), tx);
      }
    });
  }
}
