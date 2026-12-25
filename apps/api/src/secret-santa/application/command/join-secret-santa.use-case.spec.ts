import type { AttendeeId, SecretSantaUserId } from '@wishlist/common';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { uuid } from '@wishlist/common';
import { NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { Event } from '../../../event/domain/model/event.model';
import { User } from '../../../user/domain/model/user.model';
import { JoinSecretSantaUseCase } from './join-secret-santa.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('JoinSecretSantaUseCase', () => {
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const userRepository = createMock<UserRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: JoinSecretSantaUseCase;
  let organizer: User;
  let visitor: User;
  let event: Event;

  const join = (user = visitor) => useCase.execute({ currentUser: toCurrentUser(user), token: 'token' });
  const santaOf = (container: Event) =>
    new SecretSantaBuilder()
      .withShareToken('token')
      .withEventId(container.id)
      .withUsers(container.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build()));

  const use = (container: Event, santa = santaOf(container).build()) => {
    eventRepository.findByIdOrFail.mockResolvedValue(container);
    secretSantaRepository.findByShareToken.mockResolvedValue(santa);
    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa);
  };

  beforeEach(() => {
    mock.clearAllMocks();
    organizer = new UserBuilder().withEmail('organizer@test.fr').build();
    visitor = new UserBuilder().withEmail('visitor@test.fr').build();
    event = new EventBuilder().withCreator(organizer).asStandaloneSecretSanta().build();
    use(event);

    userRepository.findByIdOrFail.mockResolvedValue(visitor);
    attendeeRepository.newId.mockImplementation(() => uuid() as AttendeeId);
    secretSantaUserRepository.newId.mockImplementation(() => uuid() as SecretSantaUserId);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new JoinSecretSantaUseCase(
      eventRepository,
      attendeeRepository,
      userRepository,
      secretSantaRepository,
      secretSantaUserRepository,
      transactionManager,
    );
  });

  it('should reject an unknown token', async () => {
    secretSantaRepository.findByShareToken.mockResolvedValueOnce(undefined);

    await expect(join()).rejects.toThrow(NotFoundException);
    expect(attendeeRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a link closed or replaced while they were joining', async () => {
    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santaOf(event).build().openJoinLink());
    await expect(join()).rejects.toThrow(NotFoundException);

    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santaOf(event).build().closeJoinLink());
    await expect(join()).rejects.toThrow(NotFoundException);

    expect(attendeeRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a newcomer once the draw is done', async () => {
    use(event, santaOf(event).started().build());

    await expect(join()).rejects.toMatchObject({ code: 'SECRET_SANTA_ALREADY_STARTED' });
    expect(attendeeRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a newcomer once the date has passed', async () => {
    use(new EventBuilder().withCreator(organizer).asStandaloneSecretSanta().finished().build());

    await expect(join()).rejects.toMatchObject({ code: 'EVENT_FINISHED' });
  });

  it('should add the visitor to the participants', async () => {
    await expect(join()).resolves.toEqual({ eventId: event.id });

    const attendee = attendeeRepository.save.mock.calls[0]![0];
    const [participant] = secretSantaUserRepository.saveAll.mock.calls[0]![0];
    expect(attendee.user?.id).toBe(visitor.id);
    expect(participant?.attendeeId).toBe(attendee.id);
  });

  it('should change nothing for someone who already takes part, even after the draw', async () => {
    const container = new EventBuilder().withCreator(organizer).withAttendee(visitor).asStandaloneSecretSanta().build();
    use(container, santaOf(container).started().build());

    await expect(join()).resolves.toEqual({ eventId: container.id });
    expect(attendeeRepository.save).not.toHaveBeenCalled();
    expect(secretSantaUserRepository.saveAll).not.toHaveBeenCalled();
  });

  it('should change nothing when another request added them meanwhile', async () => {
    const joined = new EventBuilder().withCreator(organizer).withAttendee(visitor).asStandaloneSecretSanta().build();
    eventRepository.findByIdOrFail.mockResolvedValue(joined);
    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santaOf(joined).build());

    await join();

    expect(attendeeRepository.save).not.toHaveBeenCalled();
    expect(secretSantaUserRepository.saveAll).not.toHaveBeenCalled();
  });

  it('should link the account to the invitation sent to its email', async () => {
    const container = new EventBuilder()
      .withCreator(organizer)
      .withPendingAttendee(visitor.email)
      .asStandaloneSecretSanta()
      .build();
    use(container);

    await join();

    const attendee = attendeeRepository.save.mock.calls[0]![0];
    expect(attendee.id).toBe(container.attendees.find(a => a.pendingEmail === visitor.email)!.id);
    expect(attendee.user?.id).toBe(visitor.id);
    expect(secretSantaUserRepository.saveAll).not.toHaveBeenCalled();
  });

  it('should keep the place of someone invited by email until the account proves the address', async () => {
    const impostor = new UserBuilder().withEmail('victor@test.fr').withUnverifiedEmail().build();
    userRepository.findByIdOrFail.mockResolvedValueOnce(impostor);
    const container = new EventBuilder()
      .withCreator(organizer)
      .withPendingAttendee('victor@test.fr')
      .asStandaloneSecretSanta()
      .build();
    use(container, santaOf(container).started().build());

    await expect(join(impostor)).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(attendeeRepository.save).not.toHaveBeenCalled();
  });

  it('should let a newcomer join before they verify their email', async () => {
    userRepository.findByIdOrFail.mockResolvedValueOnce(
      new UserBuilder().withEmail('new@test.fr').withUnverifiedEmail().build(),
    );

    await expect(join()).resolves.toEqual({ eventId: event.id });
  });

  it('should let the organizer join their own secret santa', async () => {
    userRepository.findByIdOrFail.mockResolvedValueOnce(organizer);
    use(event, new SecretSantaBuilder().withShareToken('token').withEventId(event.id).build());

    await join(organizer);

    const [participant] = secretSantaUserRepository.saveAll.mock.calls[0]![0];
    expect(participant?.attendeeId).toBe(event.attendees[0]!.id);
  });
});
