import type { ICurrentUser, SecretSantaId } from '@wishlist/common';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { invitationRateLimitRule } from '../../../event/application/invitation-rate-limit';
import { AttendeeAddedEvent } from '../../../event/domain/event/attendee-added.event';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { type EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { SecretSantaUser } from '../../domain/model/secret-santa-user.model';
import { type SecretSantaInvitee, toInvitedAttendees, uniqueInvitees } from '../standalone-secret-santa';

export type InviteSecretSantaParticipantsInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
  participants: SecretSantaInvitee[];
};

export type InviteSecretSantaParticipantsOutput = {
  /** The participants added: the emails already taking part are skipped. */
  users: SecretSantaUser[];
};

/** Adds people to a standalone Secret Santa: they become attendees of its event and participants at once. */
@Injectable()
export class InviteSecretSantaParticipantsUseCase {
  private readonly logger = getLogger(InviteSecretSantaParticipantsUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly userRepository: UserRepository,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
  ) {}

  async execute(input: InviteSecretSantaParticipantsInput): Promise<InviteSecretSantaParticipantsOutput> {
    const { currentUser, secretSantaId } = input;
    this.logger.info('Invite secret santa participants request received', { secretSantaId, userId: currentUser.id });

    const invited = await this.transactionManager.runInTransaction(async tx => {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId, tx);

      if (!event.canEdit(currentUser)) {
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

      // The organizer may invite themselves here after having chosen not to take part
      const attendeesByEmail = new Map(event.presentAttendees().map(attendee => [attendee.getEmail(), attendee]));
      const invitees = uniqueInvitees(input.participants, []);
      const returningAttendees = invitees.flatMap(invitee => {
        const attendee = attendeesByEmail.get(invitee.email);
        return attendee && !secretSanta.hasUser(attendee.id) ? [attendee] : [];
      });
      const newInvitees = invitees.filter(invitee => !attendeesByEmail.has(invitee.email));

      await this.rateLimiter.consume(
        [invitationRateLimitRule(currentUser.id, this.rateLimitConfig)],
        newInvitees.length,
      );

      const newAttendees = await toInvitedAttendees({
        eventId: event.id,
        invitees: newInvitees,
        userRepository: this.userRepository,
        attendeeRepository: this.attendeeRepository,
        tx,
      });

      const users = [...returningAttendees, ...newAttendees].map(attendee =>
        SecretSantaUser.create({
          id: this.secretSantaUserRepository.newId(),
          secretSantaId: secretSanta.id,
          attendeeId: attendee.id,
        }),
      );

      for (const attendee of newAttendees) {
        await this.attendeeRepository.save(attendee, tx);
      }
      await this.secretSantaUserRepository.saveAll(users, tx);

      return { event, newAttendees, users };
    });

    const { event, newAttendees, users } = invited;
    const invitedBy = await this.userRepository.findByIdOrFail(currentUser.id);
    const updatedEvent = event.addAttendees(newAttendees);
    for (const newAttendee of newAttendees) {
      await this.eventBus.publish(new AttendeeAddedEvent({ event: updatedEvent, newAttendee, invitedBy }));
    }

    return { users };
  }
}
