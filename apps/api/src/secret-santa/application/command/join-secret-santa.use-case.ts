import type { EventId, ICurrentUser } from '@wishlist/common';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { AttendeeRole } from '../../../event/domain/attendee-role.enum';
import { EventAttendee } from '../../../event/domain/model/event-attendee.model';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { type EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { SecretSantaUser } from '../../domain/model/secret-santa-user.model';

export type JoinSecretSantaInput = {
  currentUser: ICurrentUser;
  token: string;
};

export type JoinSecretSantaOutput = {
  eventId: EventId;
};

/** Whoever holds the invitation link of a standalone Secret Santa takes part in it, until the draw. */
@Injectable()
export class JoinSecretSantaUseCase {
  private readonly logger = getLogger(JoinSecretSantaUseCase.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly userRepository: UserRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: JoinSecretSantaInput): Promise<JoinSecretSantaOutput> {
    const { currentUser, token } = input;
    const found = await this.secretSantaRepository.findByShareToken(token);
    if (!found) throw new NotFoundException('Secret santa not found');

    this.logger.info('Join secret santa request received', { secretSantaId: found.id, userId: currentUser.id });

    const user = await this.userRepository.findByIdOrFail(currentUser.id);

    // Joining several times at once makes one participant, and nobody joins while the draw is made
    await this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(found.id, tx);
      // The organizer may have closed or replaced the link meanwhile
      if (secretSanta.shareToken !== token) throw new NotFoundException('Secret santa not found');

      const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId, tx);
      const existing = event.attendees.find(
        ({ user: attendeeUser, pendingEmail }) => attendeeUser?.id === user.id || pendingEmail === user.email,
      );

      // This place is for the owner of the address, and gives their draw once it is made
      if (existing?.isTemporaryAttendee() && !user.isEmailVerified()) {
        throw new BusinessRuleException('EMAIL_NOT_VERIFIED', 'The email of the user must be verified first');
      }

      if (existing && secretSanta.hasUser(existing.id)) {
        // Invited by email, then signed up: the account may not be linked to the invitation yet
        if (existing.isTemporaryAttendee()) {
          await this.attendeeRepository.save(existing.convertTemporaryAttendeeToUser(user), tx);
        }
        return;
      }

      if (!secretSanta.canBeModified()) {
        throw new BusinessRuleException('SECRET_SANTA_ALREADY_STARTED', 'Secret santa already started');
      }

      if (event.isFinished()) {
        throw new BusinessRuleException('EVENT_FINISHED', 'Event is already finished');
      }

      const attendee = this.toAttendee({ existing, user, eventId: event.id });
      const participant = SecretSantaUser.create({
        id: this.secretSantaUserRepository.newId(),
        secretSantaId: secretSanta.id,
        attendeeId: attendee.id,
      });

      await this.attendeeRepository.save(attendee, tx);
      await this.secretSantaUserRepository.saveAll([participant], tx);
    });

    return { eventId: found.eventId };
  }

  private toAttendee(params: {
    existing?: EventAttendee;
    user: Parameters<EventAttendee['convertTemporaryAttendeeToUser']>[0];
    eventId: EventId;
  }): EventAttendee {
    const { existing, user, eventId } = params;
    if (existing) return existing.isTemporaryAttendee() ? existing.convertTemporaryAttendeeToUser(user) : existing;

    return EventAttendee.createFromExistingUser({
      id: this.attendeeRepository.newId(),
      eventId,
      user,
      role: AttendeeRole.PARTICIPANT,
    });
  }
}
