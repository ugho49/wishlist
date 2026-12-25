import type { EventId, ICurrentUser } from '@wishlist/common';
import type { WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { Wishlist } from '../../../wishlist/domain/model/wishlist.model';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';

export type OpenMySecretSantaWishlistInput = {
  currentUser: ICurrentUser;
  eventId: EventId;
};

/**
 * The list of the current user in a standalone Secret Santa. Every participant has one, always in surprise mode: it is
 * created here the first time they open the Secret Santa, however they came in (organizer, email, link).
 */
@Injectable()
export class OpenMySecretSantaWishlistUseCase {
  private readonly logger = getLogger(OpenMySecretSantaWishlistUseCase.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly userRepository: UserRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: OpenMySecretSantaWishlistInput): Promise<Wishlist> {
    const { currentUser, eventId } = input;
    const event = await this.eventRepository.findByIdOrFail(eventId);
    const participant = await this.secretSantaUserRepository.findParticipantForEvent({
      eventId,
      userId: currentUser.id,
    });

    if (!event.isStandaloneSecretSanta() || !participant) {
      throw new ForbiddenException('Only the participants of a standalone secret santa have a list in it');
    }

    const user = await this.userRepository.findByIdOrFail(currentUser.id);

    return this.transactionManager.runInTransaction(async tx => {
      // Two tabs opened at once must not create two lists
      await this.secretSantaUserRepository.lock(participant.id, tx);

      const wishlists = await this.wishlistRepository.findByEvent(eventId, tx);
      const existing = wishlists.find(list => list.isOwner(user.id) && list.mode === WishlistMode.SURPRISE);
      if (existing) return existing;

      const wishlist = Wishlist.create({
        id: this.wishlistRepository.newId(),
        title: `Liste de ${user.firstName}`,
        ownerId: user.id,
        eventIds: [eventId],
        mode: WishlistMode.SURPRISE,
      });

      this.logger.info('Creating the list of a secret santa participant...', { eventId, wishlistId: wishlist.id });
      await this.wishlistRepository.save(wishlist, tx);

      return wishlist;
    });
  }
}
