import type { AttendeeId, SecretSantaUserId } from '@wishlist/common';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { Event } from '../../../event/domain/model/event.model';
import { User } from '../../../user/domain/model/user.model';
import { SecretSanta } from '../../domain/model/secret-santa.model';
import { InviteSecretSantaParticipantsUseCase } from './invite-secret-santa-participants.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('InviteSecretSantaParticipantsUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const userRepository = createMock<UserRepository>();
  const transactionManager = createMock<TransactionManager>();
  const eventBus = createMock<EventPublisher>();
  const rateLimiter = createMock<RateLimiter>();

  let useCase: InviteSecretSantaParticipantsUseCase;
  let organizer: User;
  let participant: User;
  let event: Event;
  let santa: SecretSanta;

  const invite = (user: User, ...emails: string[]) =>
    useCase.execute({
      currentUser: toCurrentUser(user),
      secretSantaId: santa.id,
      participants: emails.map(email => ({ email })),
    });

  beforeEach(() => {
    mock.clearAllMocks();
    organizer = new UserBuilder().withEmail('organizer@test.fr').build();
    participant = new UserBuilder().withEmail('participant@test.fr').build();
    event = new EventBuilder().withCreator(organizer).withAttendee(participant).asStandaloneSecretSanta().build();
    santa = new SecretSantaBuilder()
      .withEventId(event.id)
      .withUsers(
        event.attendees
          .filter(attendee => !attendee.isCreator())
          .map(attendee => new SecretSantaUserBuilder().withAttendeeId(attendee.id).build()),
      )
      .build();

    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa);
    eventRepository.findByIdOrFail.mockResolvedValue(event);
    userRepository.findByIdOrFail.mockResolvedValue(organizer);
    userRepository.findVerifiedByEmails.mockResolvedValue([]);
    attendeeRepository.newId.mockImplementation(() => uuid() as AttendeeId);
    secretSantaUserRepository.newId.mockImplementation(() => uuid() as SecretSantaUserId);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new InviteSecretSantaParticipantsUseCase(
      secretSantaRepository,
      secretSantaUserRepository,
      eventRepository,
      attendeeRepository,
      userRepository,
      transactionManager,
      eventBus,
      rateLimiter,
      new RateLimitConfig(),
    );
  });

  it('should reject when the current user does not organize the secret santa', async () => {
    await expect(invite(participant, 'lea@test.fr')).rejects.toThrow(ForbiddenException);
    expect(secretSantaUserRepository.saveAll).not.toHaveBeenCalled();
  });

  it('should reject when the secret santa belongs to a regular event', async () => {
    eventRepository.findByIdOrFail.mockResolvedValueOnce(new EventBuilder().withCreator(organizer).build());

    await expect(invite(organizer, 'lea@test.fr')).rejects.toThrow(ForbiddenException);
    expect(secretSantaUserRepository.saveAll).not.toHaveBeenCalled();
  });

  it('should reject once the draw is done', async () => {
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder().withEventId(event.id).started().build(),
    );

    await expect(invite(organizer, 'lea@test.fr')).rejects.toThrow(BusinessRuleException);
    expect(secretSantaUserRepository.saveAll).not.toHaveBeenCalled();
  });

  it('should add and invite the new participants', async () => {
    const { users } = await invite(organizer, 'lea@test.fr', 'tom@test.fr');

    expect(users).toHaveLength(2);
    expect(attendeeRepository.save).toHaveBeenCalledTimes(2);
    expect(secretSantaUserRepository.saveAll).toHaveBeenCalledWith(users, expect.anything());
    expect(eventBus.publish).toHaveBeenCalledTimes(2);
  });

  it('should skip who already takes part', async () => {
    const { users } = await invite(organizer, participant.email);

    expect(users).toHaveLength(0);
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should let the organizer take part after all, without an invitation', async () => {
    const { users } = await invite(organizer, organizer.email);

    expect(users.map(user => user.attendeeId)).toEqual([event.attendees.find(a => a.isCreator())!.id]);
    expect(attendeeRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });
});
