import type { UserRepository } from '../../../user/domain/repository/user.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { NewsSender } from '../news-sender';

/** Sends the news to the admin who asks, as many times as needed: they still get the edition with the others. */
@Injectable()
export class SendTestNewsUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly newsSender: NewsSender,
  ) {}

  async execute({ currentUser }: { currentUser: ICurrentUser }): Promise<void> {
    const { id: userId, email } = await this.userRepository.findByIdOrFail(currentUser.id);
    await this.newsSender.send({ userId, email });
  }
}
