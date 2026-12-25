import type { UserId, WishlistId } from '@wishlist/common';
import type { SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';
import type { Wishlist } from '../../wishlist/domain/model/wishlist.model';

import { Injectable } from '@znight/core';

import { WishlistMode } from '../../wishlist/domain/wishlist-mode.enum';

/**
 * For each list in surprise mode, who takes part with its owner in a started Secret Santa of one of the list's events.
 * What they reserve there would hint at who drew the owner.
 */
@Injectable()
export class RunningDrawParticipants {
  constructor(private readonly secretSantaRepository: SecretSantaRepository) {}

  async findForWishlists(wishlists: Wishlist[]): Promise<Map<WishlistId, Set<UserId>>> {
    const surpriseLists = wishlists.filter(
      wishlist => wishlist.mode === WishlistMode.SURPRISE && wishlist.eventIds.length > 0,
    );
    if (surpriseLists.length === 0) return new Map();

    const eventIds = [...new Set(surpriseLists.flatMap(wishlist => wishlist.eventIds))];
    const participantsByEventId = await this.secretSantaRepository.findStartedParticipantsByEventIds(eventIds);

    return new Map(
      surpriseLists.map(wishlist => {
        const others = wishlist.eventIds
          .map(eventId => participantsByEventId.get(eventId) ?? [])
          .filter(participants => participants.includes(wishlist.ownerId))
          .flat()
          .filter(participant => participant !== wishlist.ownerId);

        return [wishlist.id, new Set(others)];
      }),
    );
  }

  async includes(params: { wishlist: Wishlist; userId: UserId }): Promise<boolean> {
    const participants = await this.findForWishlists([params.wishlist]);
    return participants.get(params.wishlist.id)?.has(params.userId) ?? false;
  }
}
