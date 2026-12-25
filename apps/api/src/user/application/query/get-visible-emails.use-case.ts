import type { UserRepository } from '../../domain/repository/user.repository';

import { type ICurrentUser, type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';

export type GetVisibleEmailsInput = {
  currentUser: ICurrentUser;
  userIds: UserId[];
};

/**
 * The emails that the current user may see, by user. Attending the same event shares a name, not an address: only
 * its organizers see those of the attendees. The site admins see them all.
 */
@Injectable()
export class GetVisibleEmailsUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute({ currentUser, userIds }: GetVisibleEmailsInput): Promise<Map<UserId, string>> {
    if (!currentUser.isAdmin) return await this.userRepository.findEmailsVisibleTo(currentUser.id, userIds);

    const users = await this.userRepository.findByIds(userIds);
    return new Map(users.map(({ id, email }) => [id, email]));
  }
}
