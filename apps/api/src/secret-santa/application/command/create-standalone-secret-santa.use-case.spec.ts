import type { AttendeeId, EventId, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { AttendeeAddedEvent } from '../../../event/domain/event/attendee-added.event';
import { User } from '../../../user/domain/model/user.model';
import { CreateStandaloneSecretSantaUseCase } from './create-standalone-secret-santa.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('CreateStandaloneSecretSantaUseCase', () => {
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const userRepository = createMock<UserRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const transactionManager = createMock<TransactionManager>();
  const eventBus = createMock<EventPublisher>();
  const rateLimiter = createMock<RateLimiter>();

  let useCase: CreateStandaloneSecretSantaUseCase;
  let organizer: User;
  let friend: User;

  const execute = (overrides: Partial<Parameters<CreateStandaloneSecretSantaUseCase['execute']>[0]> = {}) =>
    useCase.execute({
      currentUser: toCurrentUser(organizer),
      title: 'Noël des collègues',
      eventDate: new Date('2030-12-24'),
      budget: 20,
      organizerParticipates: true,
      participants: [
        { email: friend.email, name: 'Paulo' },
        { email: 'lea@test.fr', name: 'Léa' },
      ],
      ...overrides,
    });

  beforeEach(() => {
    mock.clearAllMocks();
    organizer = new UserBuilder().withEmail('organizer@test.fr').build();
    friend = new UserBuilder().withEmail('friend@test.fr').build();

    eventRepository.newId.mockImplementation(() => uuid() as EventId);
    attendeeRepository.newId.mockImplementation(() => uuid() as AttendeeId);
    secretSantaRepository.newId.mockImplementation(() => uuid() as SecretSantaId);
    secretSantaUserRepository.newId.mockImplementation(() => uuid() as SecretSantaUserId);
    userRepository.findByIdOrFail.mockResolvedValue(organizer);
    userRepository.findVerifiedByEmails.mockResolvedValue([friend]);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new CreateStandaloneSecretSantaUseCase(
      eventRepository,
      attendeeRepository,
      userRepository,
      secretSantaRepository,
      secretSantaUserRepository,
      transactionManager,
      eventBus,
      rateLimiter,
      new RateLimitConfig(),
    );
  });

  it('should create the secret santa, its container event and every participant', async () => {
    const { secretSanta } = await execute();

    const event = eventRepository.create.mock.calls[0]![0];
    expect(event.isStandaloneSecretSanta()).toBe(true);
    expect(event.attendees.map(attendee => attendee.getFullNameOrPendingEmail())).toEqual(
      expect.arrayContaining([`${friend.firstName} ${friend.lastName}`, 'Léa']),
    );
    expect(secretSanta.eventId).toBe(event.id);
    expect(secretSanta.shareToken).toMatch(/^[0-9a-z]{20}$/);
    expect(secretSanta.budget).toBe(20);
    expect(secretSanta.users.map(user => user.attendeeId).toSorted()).toEqual(
      event.attendees.map(attendee => attendee.id).toSorted(),
    );
    expect(secretSantaUserRepository.saveAll).toHaveBeenCalledWith(secretSanta.users, expect.anything());
  });

  it('should invite everyone but the organizer', async () => {
    await execute();

    const published = eventBus.publish.mock.calls.map(([event]) => event as AttendeeAddedEvent);
    expect(published.map(event => event.newAttendee.getEmail())).toEqual([friend.email, 'lea@test.fr']);
  });

  it('should leave the organizer out of the draw when they only run it', async () => {
    const { secretSanta } = await execute({ organizerParticipates: false });

    const event = eventRepository.create.mock.calls[0]![0];
    const creator = event.attendees.find(attendee => attendee.isCreator())!;
    expect(secretSanta.users).toHaveLength(2);
    expect(secretSanta.hasUser(creator.id)).toBe(false);
  });

  it('should count each email once and ignore the email of the organizer', async () => {
    const { secretSanta } = await execute({
      participants: [{ email: organizer.email }, { email: 'lea@test.fr' }, { email: 'lea@test.fr' }],
    });

    expect(secretSanta.users).toHaveLength(2);
    expect(rateLimiter.consume).toHaveBeenCalledWith(expect.anything(), 1);
  });

  it('should accept no participant yet: they can join with the link', async () => {
    const { secretSanta } = await execute({ participants: [] });

    expect(secretSanta.users).toHaveLength(1);
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should save nothing when the organizer sent too many invitations', async () => {
    rateLimiter.consume.mockRejectedValueOnce(new BusinessRuleException('RATE_LIMITED', 'Too many'));

    await expect(execute()).rejects.toThrow(BusinessRuleException);
    expect(transactionManager.runInTransaction).not.toHaveBeenCalled();
  });
});
