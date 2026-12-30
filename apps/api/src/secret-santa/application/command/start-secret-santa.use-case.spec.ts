import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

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
import { SecretSantaStartedEvent } from '../../domain/event/secret-santa-started.event';
import { SecretSanta } from '../../domain/model/secret-santa.model';
import { StartSecretSantaUseCase } from './start-secret-santa.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('StartSecretSantaUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const eventRepository = createMock<EventRepository>();
  const userRepository = createMock<UserRepository>();
  const eventBus = createMock<EventPublisher>();
  const transactionManager = createMock<TransactionManager>();
  const rateLimiter = createMock<RateLimiter>();

  let useCase: StartSecretSantaUseCase;
  let creator: User;
  let participant: User;
  let event: Event;
  let santa: SecretSanta;

  beforeEach(() => {
    mock.clearAllMocks();

    creator = new UserBuilder().withEmail('creator@test.fr').build();
    participant = new UserBuilder().withEmail('participant@test.fr').build();
    event = new EventBuilder().withCreator(creator).withAttendee(participant).build();
    const users = event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build());
    santa = new SecretSantaBuilder().withEventId(event.id).withUsers(users).withBudget(25).build();

    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa);
    eventRepository.findByIdOrFail.mockResolvedValue(event);
    userRepository.findByIdOrFail.mockResolvedValue(creator);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new StartSecretSantaUseCase(
      secretSantaRepository,
      eventRepository,
      userRepository,
      eventBus,
      transactionManager,
      rateLimiter,
      new RateLimitConfig(),
    );
  });

  it('should reject when the current user cannot edit the event', async () => {
    await expect(useCase.execute({ currentUser: toCurrentUser(participant), secretSantaId: santa.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject an organizer whose address is not confirmed, and count nothing', async () => {
    userRepository.findByIdOrFail.mockResolvedValueOnce(new UserBuilder().withUnverifiedEmail().build());

    await expect(
      useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id }),
    ).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(rateLimiter.consume).not.toHaveBeenCalled();
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should count the draw, and its emails with those of a cancellation', async () => {
    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(rateLimiter.consume).toHaveBeenCalledWith([
      { key: `draw:secret-santa:${santa.id}`, limit: 5, windowSeconds: 86_400 },
    ]);
    expect(rateLimiter.consume).toHaveBeenCalledWith(
      [{ key: `draw-emails:user:${creator.id}`, limit: 1000, windowSeconds: 86_400 }],
      4,
    );
  });

  it('should not draw nor write to anyone over the limit', async () => {
    rateLimiter.consume.mockRejectedValueOnce(new BusinessRuleException('RATE_LIMITED', 'Too many requests'));

    await expect(
      useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id }),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject when the secret santa is already started', async () => {
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder()
        .withEventId(event.id)
        .withUsers(event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build()))
        .started()
        .build(),
    );

    await expect(
      useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id }),
    ).rejects.toMatchObject({ code: 'SECRET_SANTA_ALREADY_STARTED' });
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject when the event is already finished', async () => {
    const finishedEvent = new EventBuilder().withCreator(creator).withAttendee(participant).finished().build();
    const users = finishedEvent.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build());
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder().withEventId(finishedEvent.id).withUsers(users).build(),
    );
    eventRepository.findByIdOrFail.mockResolvedValueOnce(finishedEvent);

    await expect(
      useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id }),
    ).rejects.toMatchObject({ code: 'EVENT_FINISHED' });
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject when there are not enough users to start', async () => {
    const soloEvent = new EventBuilder().withCreator(creator).build();
    const users = soloEvent.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build());
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder().withEventId(soloEvent.id).withUsers(users).build(),
    );
    eventRepository.findByIdOrFail.mockResolvedValueOnce(soloEvent);

    await expect(
      useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id }),
    ).rejects.toMatchObject({ code: 'SECRET_SANTA_DRAW_IMPOSSIBLE' });
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should assign the draw, persist in a transaction and publish an event', async () => {
    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(transactionManager.runInTransaction).toHaveBeenCalledTimes(1);
    expect(secretSantaRepository.save).toHaveBeenCalledTimes(1);

    const savedSanta = secretSantaRepository.save.mock.calls[0]?.[0];
    expect(savedSanta?.isStarted()).toBe(true);
    expect(savedSanta?.users.every(user => user.drawUserId !== undefined && !user.hasRevealedDraw())).toBe(true);

    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    const published = eventBus.publish.mock.calls[0]?.[0];
    expect(published).toBeInstanceOf(SecretSantaStartedEvent);
    expect(published).toMatchObject({
      eventTitle: event.title,
      eventId: event.id,
      budget: 25,
      drawns: event.attendees.map(attendee => ({ email: attendee.getEmail(), userId: attendee.user?.id })),
    });
  });
});
