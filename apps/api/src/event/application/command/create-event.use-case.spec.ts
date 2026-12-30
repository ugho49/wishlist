import type { AttendeeId, EventId } from '@wishlist/common';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { User } from '../../../user/domain/model/user.model';
import { AttendeeRole } from '../../domain/attendee-role.enum';
import { AttendeeAddedEvent } from '../../domain/event/attendee-added.event';
import { AttendeeInviter } from '../attendee-inviter';
import { InviteeEmails } from '../invitee-emails';
import { CreateEventUseCase } from './create-event.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('CreateEventUseCase', () => {
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const userRepository = createMock<UserRepository>();
  const eventBus = createMock<EventPublisher>();
  const rateLimiter = createMock<RateLimiter>();
  const rateLimitConfig = new RateLimitConfig();

  let useCase: CreateEventUseCase;
  let creator: User;
  let eventId: EventId;

  beforeEach(() => {
    mock.clearAllMocks();

    creator = new UserBuilder().withEmail('creator@test.fr').build();
    eventId = uuid() as EventId;

    eventRepository.newId.mockReturnValue(eventId);
    attendeeRepository.newId.mockImplementation(() => uuid() as AttendeeId);
    userRepository.findVerifiedByEmails.mockResolvedValue([]);
    userRepository.findByIdOrFail.mockResolvedValue(creator);
    rateLimiter.consume.mockResolvedValue(undefined);

    useCase = new CreateEventUseCase(
      eventRepository,
      attendeeRepository,
      userRepository,
      eventBus,
      new InviteeEmails(userRepository),
      new AttendeeInviter(userRepository, attendeeRepository, rateLimiter, rateLimitConfig),
    );
  });

  it('should not create the event when the invitation quota of the current user is reached', async () => {
    rateLimiter.consume.mockRejectedValueOnce(new BusinessRuleException('RATE_LIMITED', 'Too many requests'));

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(creator),
        newEvent: {
          title: 'Anniversaire',
          eventDate: new Date(Date.now() + 86_400_000),
          attendees: [{ email: 'invite@test.fr' }],
        },
      }),
    ).rejects.toThrow(BusinessRuleException);
    expect(userRepository.findVerifiedByEmails).not.toHaveBeenCalled();
    expect(eventRepository.create).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  describe('when the address of the creator is not confirmed', () => {
    const createEvent = (attendees?: { email: string }[]) =>
      useCase.execute({
        currentUser: toCurrentUser(creator),
        newEvent: { title: 'Anniversaire', eventDate: new Date(Date.now() + 86_400_000), attendees },
      });

    beforeEach(() => {
      creator = new UserBuilder().withEmail('creator@test.fr').withUnverifiedEmail().build();
      userRepository.findByIdOrFail.mockResolvedValue(creator);
    });

    it('should not invite anybody', async () => {
      await expect(createEvent([{ email: 'invite@test.fr' }])).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
      expect(rateLimiter.consume).not.toHaveBeenCalled();
      expect(eventRepository.create).not.toHaveBeenCalled();
      expect(eventBus.publish).not.toHaveBeenCalled();
    });

    it('should create the event without guests', async () => {
      const { event } = await createEvent();

      expect(eventRepository.create).toHaveBeenCalledWith(event);
      expect(event.attendees).toMatchObject([{ user: { id: creator.id } }]);
    });
  });

  it('should count each invited email once against the invitation quota, never the creator', async () => {
    const { event } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      newEvent: {
        title: 'Anniversaire',
        eventDate: new Date(Date.now() + 86_400_000),
        attendees: [
          { email: 'pending@test.fr' },
          { email: 'pending@test.fr', role: AttendeeRole.ADMIN },
          { email: creator.email },
          { email: 'other@test.fr' },
        ],
      },
    });

    expect(rateLimiter.consume).toHaveBeenCalledWith(
      [{ key: `invitation:user:${creator.id}`, limit: rateLimitConfig.invitationsPerUser, windowSeconds: 86_400 }],
      2,
    );
    expect(userRepository.findVerifiedByEmails).toHaveBeenCalledWith(['pending@test.fr', 'other@test.fr'], undefined);
    expect(event.attendees.map(a => a.pendingEmail ?? a.user?.email).sort()).toEqual(
      [creator.email, 'pending@test.fr', 'other@test.fr'].sort(),
    );
    expect(event.attendees.find(a => a.pendingEmail === 'pending@test.fr')?.role).toBe(AttendeeRole.PARTICIPANT);
    expect(eventBus.publish).toHaveBeenCalledTimes(2);
  });

  it('should create the event with the current user as creator and publish nothing', async () => {
    const { event } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      newEvent: {
        title: 'Anniversaire',
        description: 'Une fête',
        icon: '🎂',
        eventDate: new Date(Date.now() + 86_400_000),
      },
    });

    expect(event.id).toBe(eventId);
    expect(event.title).toBe('Anniversaire');
    expect(event.attendees).toHaveLength(1);
    expect(event.attendees[0]?.user?.id).toBe(creator.id);
    expect(event.attendees[0]?.role).toBe(AttendeeRole.CREATOR);
    expect(eventRepository.create).toHaveBeenCalledWith(event);
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should add an existing user as attendee and publish an event', async () => {
    const invitee = new UserBuilder().withEmail('invite@test.fr').build();
    userRepository.findVerifiedByEmails.mockResolvedValueOnce([invitee]);

    const { event } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      newEvent: {
        title: 'Anniversaire',
        eventDate: new Date(Date.now() + 86_400_000),
        attendees: [{ email: invitee.email, role: AttendeeRole.ADMIN }],
      },
    });

    const invitedAttendee = event.attendees.find(a => a.user?.id === invitee.id);
    expect(invitedAttendee?.role).toBe(AttendeeRole.ADMIN);
    expect(event.attendees).toHaveLength(2);
    expect(eventRepository.create).toHaveBeenCalledWith(event);
    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    expect(eventBus.publish.mock.calls[0]?.[0]).toBeInstanceOf(AttendeeAddedEvent);
  });

  it('should invite once someone picked in the circle whose email is typed too', async () => {
    const friend = new UserBuilder().withEmail('friend@test.fr').build();
    userRepository.findInCircle.mockResolvedValueOnce([friend]);
    userRepository.findVerifiedByEmails.mockResolvedValueOnce([friend]);

    const { event } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      newEvent: {
        title: 'Anniversaire',
        eventDate: new Date(Date.now() + 86_400_000),
        attendees: [{ userId: friend.id, role: AttendeeRole.ADMIN }, { email: friend.email }],
      },
    });

    expect(event.attendees.map(({ user, role }) => [user?.id, role])).toEqual([
      [creator.id, AttendeeRole.CREATOR],
      [friend.id, AttendeeRole.ADMIN],
    ]);
  });

  it('should add a pending attendee when the email is unknown', async () => {
    const { event } = await useCase.execute({
      currentUser: toCurrentUser(creator),
      newEvent: {
        title: 'Anniversaire',
        eventDate: new Date(Date.now() + 86_400_000),
        attendees: [{ email: 'pending@test.fr' }],
      },
    });

    const pendingAttendee = event.attendees.find(a => a.pendingEmail === 'pending@test.fr');
    expect(pendingAttendee?.user).toBeUndefined();
    expect(pendingAttendee?.role).toBe(AttendeeRole.PARTICIPANT);
    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    expect(eventBus.publish.mock.calls[0]?.[0]).toBeInstanceOf(AttendeeAddedEvent);
  });
});
