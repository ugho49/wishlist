import type { ICurrentUser } from '@wishlist/common';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { invitationRateLimitRule } from '../../../event/application/invitation-rate-limit';
import { AttendeeRole } from '../../../event/domain/attendee-role.enum';
import { AttendeeAddedEvent } from '../../../event/domain/event/attendee-added.event';
import { EventKind } from '../../../event/domain/event-kind.enum';
import { Event } from '../../../event/domain/model/event.model';
import { EventAttendee } from '../../../event/domain/model/event-attendee.model';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { type EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { SecretSanta } from '../../domain/model/secret-santa.model';
import { SecretSantaUser } from '../../domain/model/secret-santa-user.model';
import { type SecretSantaInvitee, toInvitedAttendees, uniqueInvitees } from '../standalone-secret-santa';

export type CreateStandaloneSecretSantaInput = {
  currentUser: ICurrentUser;
  title: string;
  /** The day the gifts are exchanged. */
  eventDate: Date;
  description?: string;
  budget?: number;
  /** False when the organizer only runs the draw. */
  organizerParticipates: boolean;
  participants: SecretSantaInvitee[];
};

export type CreateStandaloneSecretSantaOutput = {
  secretSanta: SecretSanta;
};

/**
 * Creates a Secret Santa and its participants in one go, for people who want nothing else. An event of kind
 * SECRET_SANTA holds them behind the scenes, so the draw, the lists and the notifications work as in any event.
 */
@Injectable()
export class CreateStandaloneSecretSantaUseCase {
  private readonly logger = getLogger(CreateStandaloneSecretSantaUseCase.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly userRepository: UserRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
  ) {}

  async execute(input: CreateStandaloneSecretSantaInput): Promise<CreateStandaloneSecretSantaOutput> {
    const { currentUser } = input;
    const invitees = uniqueInvitees(input.participants, [currentUser.email]);
    this.logger.info('Create standalone secret santa request received', {
      userId: currentUser.id,
      invitees: invitees.length,
    });

    await this.rateLimiter.consume([invitationRateLimitRule(currentUser.id, this.rateLimitConfig)], invitees.length);

    const organizer = await this.userRepository.findByIdOrFail(currentUser.id);
    const eventId = this.eventRepository.newId();

    const organizerAttendee = EventAttendee.createFromExistingUser({
      id: this.attendeeRepository.newId(),
      eventId,
      user: organizer,
      role: AttendeeRole.CREATOR,
    });
    const invitedAttendees = await toInvitedAttendees({
      eventId,
      invitees,
      userRepository: this.userRepository,
      attendeeRepository: this.attendeeRepository,
    });

    const event = Event.create({
      id: eventId,
      title: input.title,
      description: input.description,
      eventDate: input.eventDate,
      kind: EventKind.SECRET_SANTA,
      attendees: [organizerAttendee, ...invitedAttendees],
    });

    const draft = SecretSanta.create({
      id: this.secretSantaRepository.newId(),
      eventId,
      description: input.description,
      budget: input.budget,
      joinableByLink: true,
    });
    const participants = input.organizerParticipates ? [organizerAttendee, ...invitedAttendees] : invitedAttendees;
    const secretSanta = new SecretSanta({
      ...draft,
      users: participants.map(attendee =>
        SecretSantaUser.create({
          id: this.secretSantaUserRepository.newId(),
          secretSantaId: draft.id,
          attendeeId: attendee.id,
        }),
      ),
    });

    await this.transactionManager.runInTransaction(async tx => {
      await this.eventRepository.create(event, tx);
      await this.secretSantaRepository.save(secretSanta, tx);
      await this.secretSantaUserRepository.saveAll(secretSanta.users, tx);
    });

    for (const newAttendee of invitedAttendees) {
      await this.eventBus.publish(new AttendeeAddedEvent({ event, newAttendee, invitedBy: organizer }));
    }

    return { secretSanta };
  }
}
