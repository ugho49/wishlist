import type { ICurrentUser, SecretSantaId } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { type EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import { SecretSantaCancelledEvent } from '../../domain/event/secret-santa-cancelled.event';

export type CancelSecretSantaInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
};

@Injectable()
export class CancelSecretSantaUseCase {
  private readonly logger = getLogger(CancelSecretSantaUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
  ) {}

  async execute(command: CancelSecretSantaInput): Promise<void> {
    this.logger.info('Cancel secret santa request received', { command });
    const cancelled = await this.transactionManager.runInTransaction(async tx => {
      const current = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(current.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      // Two clicks at once: the draw is already cancelled, and everyone knows
      if (current.isCreated()) return;

      const secretSanta = current.cancel();

      this.logger.info('Saving secret santa...', { secretSantaId: secretSanta.id });
      await this.secretSantaRepository.save(secretSanta, tx);
      await this.secretSantaUserRepository.saveAll(secretSanta.users, tx);

      // Their place was only kept for the draw that ends here: the next one is made without them
      for (const leaver of event.attendees.filter(attendee => attendee.hasLeft())) {
        const participation = secretSanta.users.find(user => user.attendeeId === leaver.id);
        if (participation) await this.secretSantaUserRepository.delete(participation, tx);
        await this.attendeeRepository.delete(leaver.id, tx);
      }

      return { event, secretSanta };
    });

    if (!cancelled) return;

    const { event, secretSanta } = cancelled;
    const secretSantaAttendeeIds = secretSanta.users.map(user => user.attendeeId);
    const attendees = event
      .presentAttendees()
      .filter(attendee => secretSantaAttendeeIds.includes(attendee.id))
      .map(attendee => ({ attendeeId: attendee.id, email: attendee.getEmail(), userId: attendee.user?.id }));

    await this.eventBus.publish(
      new SecretSantaCancelledEvent({
        eventTitle: event.title,
        eventId: secretSanta.eventId,
        organizers: event.organizerNames(),
        isStandalone: event.isStandaloneSecretSanta(),
        attendees,
      }),
    );
  }
}
