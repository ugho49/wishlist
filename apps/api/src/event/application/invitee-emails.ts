import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { UserRepository } from '../../user/domain/repository/user.repository';

import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';

/** Who an organizer invites: an address, or someone they already attend an event with, whose address they may not see. */
export type Invitee = { email: string; userId?: undefined } | { userId: UserId; email?: undefined };

/** Finds the address behind each {@link Invitee}. */
@Injectable()
export class InviteeEmails {
  constructor(private readonly userRepository: UserRepository) {}

  /** In the order of the invitees. Refuses the id of anyone outside of the circle of the current user. */
  async resolve(currentUserId: UserId, invitees: Invitee[], tx?: DrizzleTransaction): Promise<string[]> {
    const ids = invitees.flatMap(({ userId }) => (userId ? [userId] : []));
    const users = ids.length > 0 ? await this.userRepository.findInCircle({ userId: currentUserId, ids }, tx) : [];
    const emailById = new Map(users.map(({ id, email }) => [id, email]));

    return invitees.map(invitee => {
      const email = invitee.userId ? emailById.get(invitee.userId) : invitee.email;
      if (!email) throw new NotFoundException(`User ${invitee.userId} not found`);
      return email;
    });
  }
}
