import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { Event } from '../../../event/domain/model/event.model';
import { User } from '../../../user/domain/model/user.model';
import { SecretSantaCancelledEvent } from '../../domain/event/secret-santa-cancelled.event';
import { SecretSanta } from '../../domain/model/secret-santa.model';
import { CancelSecretSantaUseCase } from './cancel-secret-santa.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('CancelSecretSantaUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const transactionManager = createMock<TransactionManager>();
  const eventBus = createMock<EventPublisher>();

  let useCase: CancelSecretSantaUseCase;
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
    santa = new SecretSantaBuilder().withEventId(event.id).withUsers(users).started().build();

    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa);
    eventRepository.findByIdOrFail.mockResolvedValue(event);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new CancelSecretSantaUseCase(
      secretSantaRepository,
      secretSantaUserRepository,
      eventRepository,
      attendeeRepository,
      transactionManager,
      eventBus,
    );
  });

  it('should reject when the current user cannot edit the event', async () => {
    await expect(useCase.execute({ currentUser: toCurrentUser(participant), secretSantaId: santa.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should do nothing, without telling anyone again, when the draw is already cancelled', async () => {
    const users = event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build());
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder().withEventId(event.id).withUsers(users).build(),
    );

    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(secretSantaRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should cancel the secret santa, persist in a transaction and publish an event', async () => {
    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(transactionManager.runInTransaction).toHaveBeenCalledTimes(1);
    expect(secretSantaRepository.save).toHaveBeenCalledTimes(1);
    expect(secretSantaUserRepository.saveAll).toHaveBeenCalledTimes(1);

    const savedSanta = secretSantaRepository.save.mock.calls[0]?.[0];
    expect(savedSanta?.isCreated()).toBe(true);
    expect(savedSanta?.users.every(user => user.drawUserId === undefined && !user.hasRevealedDraw())).toBe(true);

    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    const published = eventBus.publish.mock.calls[0]?.[0];
    expect(published).toBeInstanceOf(SecretSantaCancelledEvent);
    expect(published).toMatchObject({
      eventTitle: event.title,
      eventId: event.id,
      attendees: event.attendees.map(attendee => ({ email: attendee.getEmail(), userId: attendee.user?.id })),
    });
  });

  it('should take out for good those who deleted their account since the draw', async () => {
    const eventWithLeaver = new Event({
      ...event,
      attendees: event.attendees.map(a => (a.user?.id === participant.id ? a.leave(new Date()) : a)),
    });
    const leaver = eventWithLeaver.attendees.find(attendee => attendee.hasLeft())!;
    eventRepository.findByIdOrFail.mockResolvedValueOnce(eventWithLeaver);

    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(secretSantaUserRepository.delete.mock.calls.map(([user]) => user.id)).toEqual([
      santa.users.find(user => user.attendeeId === leaver.id)!.id,
    ]);
    expect(attendeeRepository.delete).toHaveBeenCalledWith(leaver.id, expect.anything());
    expect(eventBus.publish.mock.calls[0]?.[0]).toMatchObject({
      attendees: [{ email: creator.email, userId: creator.id }],
    });
  });

  it('should clear an already revealed draw', async () => {
    const giver = new SecretSantaUserBuilder().withAttendeeId(event.attendees[0]!.id).build();
    const receiver = new SecretSantaUserBuilder()
      .withAttendeeId(event.attendees[1]!.id)
      .withDraw(giver.id)
      .revealed()
      .build();
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder().withEventId(event.id).withUsers([giver, receiver]).started().build(),
    );

    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    const savedUsers = secretSantaUserRepository.saveAll.mock.calls[0]?.[0];
    expect(savedUsers?.every(user => user.drawUserId === undefined && !user.hasRevealedDraw())).toBe(true);
  });
});
