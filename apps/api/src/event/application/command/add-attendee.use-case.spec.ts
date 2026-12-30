import type { AttendeeId } from '@wishlist/common';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';
import { ForbiddenException, NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { User } from '../../../user/domain/model/user.model';
import { AttendeeRole } from '../../domain/attendee-role.enum';
import { AttendeeAddedEvent } from '../../domain/event/attendee-added.event';
import { Event } from '../../domain/model/event.model';
import { AttendeeInviter } from '../attendee-inviter';
import { InviteeEmails } from '../invitee-emails';
import { AddAttendeeUseCase } from './add-attendee.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('AddAttendeeUseCase', () => {
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const userRepository = createMock<UserRepository>();
  const transactionManager = createMock<TransactionManager>();
  const eventBus = createMock<EventPublisher>();
  const rateLimiter = createMock<RateLimiter>();
  const rateLimitConfig = new RateLimitConfig();

  let useCase: AddAttendeeUseCase;
  let creator: User;
  let event: Event;
  let attendeeId: AttendeeId;

  beforeEach(() => {
    mock.clearAllMocks();

    creator = new UserBuilder().withEmail('creator@test.fr').build();
    event = new EventBuilder().withCreator(creator).build();
    attendeeId = uuid() as AttendeeId;

    eventRepository.lockByIdOrFail.mockResolvedValue(event);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));
    attendeeRepository.newId.mockReturnValue(attendeeId);
    userRepository.findVerifiedByEmails.mockResolvedValue([]);
    userRepository.findByIdOrFail.mockResolvedValue(creator);
    rateLimiter.consume.mockResolvedValue(undefined);

    useCase = new AddAttendeeUseCase(
      eventRepository,
      attendeeRepository,
      userRepository,
      transactionManager,
      eventBus,
      new InviteeEmails(userRepository),
      new AttendeeInviter(userRepository, attendeeRepository, rateLimiter, rateLimitConfig),
    );
  });

  it('should reject when the current user cannot edit the event', async () => {
    const stranger = new UserBuilder().withEmail('stranger@test.fr').build();

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(stranger),
        eventId: event.id,
        newAttendee: { email: 'invite@test.fr' },
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(attendeeRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject an organizer whose address is not confirmed', async () => {
    userRepository.findByIdOrFail.mockResolvedValueOnce(new UserBuilder().withUnverifiedEmail().build());

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(creator),
        eventId: event.id,
        newAttendee: { email: 'invite@test.fr' },
      }),
    ).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(rateLimiter.consume).not.toHaveBeenCalled();
    expect(attendeeRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject when the attendee already exists', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(creator),
        eventId: event.id,
        newAttendee: { email: creator.email },
      }),
    ).rejects.toMatchObject({ code: 'ATTENDEE_ALREADY_INVITED' });
    expect(attendeeRepository.save).not.toHaveBeenCalled();
  });

  it('should not look the email up when the invitation quota of the current user is reached', async () => {
    rateLimiter.consume.mockRejectedValueOnce(new BusinessRuleException('RATE_LIMITED', 'Too many requests'));

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(creator),
        eventId: event.id,
        newAttendee: { email: 'invite@test.fr' },
      }),
    ).rejects.toThrow(BusinessRuleException);
    expect(rateLimiter.consume).toHaveBeenCalledWith(
      [{ key: `invitation:user:${creator.id}`, limit: rateLimitConfig.invitationsPerUser, windowSeconds: 86_400 }],
      1,
    );
    expect(userRepository.findVerifiedByEmails).not.toHaveBeenCalled();
    expect(attendeeRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should add an existing user as attendee and publish an event', async () => {
    const invitee = new UserBuilder().withEmail('invite@test.fr').build();
    userRepository.findVerifiedByEmails.mockResolvedValueOnce([invitee]);

    const { attendee } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      eventId: event.id,
      newAttendee: { email: invitee.email, role: AttendeeRole.ADMIN },
    });

    expect(attendee.id).toBe(attendeeId);
    expect(attendee.user?.id).toBe(invitee.id);
    expect(attendee.role).toBe(AttendeeRole.ADMIN);
    expect(attendeeRepository.save).toHaveBeenCalledWith(attendee, expect.anything());
    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    expect(eventBus.publish.mock.calls[0]?.[0]).toBeInstanceOf(AttendeeAddedEvent);
  });

  it('should add someone of the circle by their id, without needing their email', async () => {
    const friend = new UserBuilder().withEmail('friend@test.fr').build();
    userRepository.findInCircle.mockResolvedValueOnce([friend]);
    userRepository.findVerifiedByEmails.mockResolvedValueOnce([friend]);

    const { attendee } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      eventId: event.id,
      newAttendee: { userId: friend.id },
    });

    expect(attendee.user?.id).toBe(friend.id);
    expect(userRepository.findVerifiedByEmails).toHaveBeenCalledWith([friend.email], expect.anything());
  });

  it('should refuse the id of someone outside of the circle', async () => {
    userRepository.findInCircle.mockResolvedValueOnce([]);

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(creator),
        eventId: event.id,
        newAttendee: { userId: new UserBuilder().build().id },
      }),
    ).rejects.toThrow(NotFoundException);
    expect(attendeeRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should add a pending attendee when the email is unknown', async () => {
    const { attendee } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      eventId: event.id,
      newAttendee: { email: 'pending@test.fr' },
    });

    expect(attendee.user).toBeUndefined();
    expect(attendee.pendingEmail).toBe('pending@test.fr');
    expect(attendee.role).toBe(AttendeeRole.PARTICIPANT);
    expect(attendeeRepository.save).toHaveBeenCalledWith(attendee, expect.anything());
    expect(eventBus.publish).toHaveBeenCalledTimes(1);
  });
});
