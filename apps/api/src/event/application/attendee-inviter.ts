import type { EventId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { RateLimiter } from '../../core/rate-limit/rate-limiter';
import type { UserRepository } from '../../user/domain/repository/user.repository';
import type { EventAttendeeRepository } from '../domain/repository/event-attendee.repository';

import { Injectable } from '@znight/core';
import { BadRequestException } from '@znight/http';
import { uniqBy } from 'lodash';

import { RateLimitConfig } from '../../core/rate-limit/rate-limit.config';
import { AttendeeRole } from '../domain/attendee-role.enum';
import { EventAttendee } from '../domain/model/event-attendee.model';
import { invitationRateLimitRule } from './invitation-rate-limit';

export type Invitation = {
  email: string;
  /** How the organizer calls them: shown until they have an account. */
  name?: string;
  /** A participant when left out. */
  role?: AttendeeRole;
};

/** Each email once, without the ones to leave out (the organizer, people already there). */
export function uniqueInvitations<T extends Invitation>(invitations: T[], excludedEmails: string[] = []): T[] {
  return uniqBy(invitations, 'email').filter(({ email }) => !excludedEmails.includes(email));
}

/** The one way to make attendees out of invited people. Saving them is left to the caller. */
@Injectable()
export class AttendeeInviter {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
  ) {}

  /** Linked to their verified account when they have one, pending otherwise. Counts in the daily invitations. */
  async invite(
    params: { eventId: EventId; invitedBy: UserId; invitations: Invitation[] },
    tx?: DrizzleTransaction,
  ): Promise<EventAttendee[]> {
    const { eventId, invitedBy, invitations } = params;
    if (invitations.length === 0) return [];

    if (invitations.some(({ role }) => role === AttendeeRole.CREATOR)) {
      throw new BadRequestException('Cannot assign the creator role to an invited attendee');
    }

    await this.rateLimiter.consume([invitationRateLimitRule(invitedBy, this.rateLimitConfig)], invitations.length);

    const users = await this.userRepository.findVerifiedByEmails(
      invitations.map(({ email }) => email),
      tx,
    );
    const userByEmail = new Map(users.map(user => [user.email, user]));

    return invitations.map(({ email, name, role = AttendeeRole.PARTICIPANT }) => {
      const id = this.attendeeRepository.newId();
      const user = userByEmail.get(email);

      return user
        ? EventAttendee.createFromExistingUser({ id, eventId, user, role })
        : EventAttendee.createFromNonExistingUser({ id, eventId, role, pendingEmail: email, pendingName: name });
    });
  }
}
