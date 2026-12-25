import type { AttendeeId, EventId } from '@wishlist/common';
import type { RateLimiter } from '../../core/rate-limit/rate-limiter';
import type { UserRepository } from '../../user/domain/repository/user.repository';
import type { EventAttendeeRepository } from '../domain/repository/event-attendee.repository';

import { uuid } from '@wishlist/common';
import { BadRequestException } from '@znight/http';

import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { createMock } from '../../../test-utils/mocks';
import { RateLimitConfig } from '../../core/rate-limit/rate-limit.config';
import { AttendeeRole } from '../domain/attendee-role.enum';
import { AttendeeInviter, type Invitation, uniqueInvitations } from './attendee-inviter';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('AttendeeInviter', () => {
  const userRepository = createMock<UserRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const rateLimiter = createMock<RateLimiter>();
  const inviter = new AttendeeInviter(userRepository, attendeeRepository, rateLimiter, new RateLimitConfig());

  const organizer = new UserBuilder().withEmail('organizer@test.fr').build();
  const friend = new UserBuilder().withEmail('friend@test.fr').build();
  const eventId = uuid() as EventId;
  const invite = (...invitations: Invitation[]) => inviter.invite({ eventId, invitedBy: organizer.id, invitations });

  beforeEach(() => {
    mock.clearAllMocks();
    attendeeRepository.newId.mockImplementation(() => uuid() as AttendeeId);
    userRepository.findVerifiedByEmails.mockResolvedValue([friend]);
  });

  it('should link who has an account, and keep the address and the name of the others', async () => {
    const attendees = await invite(
      { email: friend.email, name: 'Paulo', role: AttendeeRole.ADMIN },
      { email: 'lea@test.fr', name: 'Léa' },
    );

    expect(attendees).toMatchObject([
      { eventId, user: { id: friend.id }, pendingEmail: undefined, role: AttendeeRole.ADMIN },
      { eventId, user: undefined, pendingEmail: 'lea@test.fr', pendingName: 'Léa', role: AttendeeRole.PARTICIPANT },
    ]);
    expect(rateLimiter.consume).toHaveBeenCalledWith(expect.anything(), 2);
  });

  it('should count nothing when nobody is invited', async () => {
    expect(await invite()).toEqual([]);
    expect(rateLimiter.consume).not.toHaveBeenCalled();
  });

  it('should not make anyone the creator of the event', async () => {
    await expect(invite({ email: 'lea@test.fr', role: AttendeeRole.CREATOR })).rejects.toThrow(BadRequestException);
    expect(rateLimiter.consume).not.toHaveBeenCalled();
  });

  it('should invite each address once', () => {
    const invitations = [{ email: 'lea@test.fr' }, { email: organizer.email }, { email: 'lea@test.fr' }];

    expect(uniqueInvitations(invitations, [organizer.email])).toEqual([{ email: 'lea@test.fr' }]);
  });
});
