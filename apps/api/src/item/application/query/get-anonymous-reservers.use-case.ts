import type { ICurrentUser, UserId, WishlistId } from '@wishlist/common';

import { FeatureFlags } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { type FeatureFlagProvider } from '../../../core/feature-flag/feature-flag.provider';
import { type SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import { type WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';

export type GetAnonymousReserversInput = {
  currentUser: ICurrentUser;
  wishlistIds: WishlistId[];
};

export type GetAnonymousReserversOutput = {
  /** For each requested list, the reservers whose identity is hidden from the current user (every list is a key). */
  anonymousReservers: Map<WishlistId, Set<UserId>>;
};

/**
 * Who reserved what would hint at who drew whom in a Secret Santa. So, when the owner of a list in surprise mode takes
 * part in a started Secret Santa of one of the list's events, the other participants of that draw who reserve on the
 * list stay anonymous.
 *
 * Out of the rule: the lists in shared mode, the reservers outside the draw, and the current user's own reservations.
 * Behind the `hide-reserved-by-when-secret-santa-is-on` feature flag, evaluated for the current user.
 */
@Injectable()
export class GetAnonymousReserversUseCase {
  constructor(
    private readonly featureFlagProvider: FeatureFlagProvider,
    private readonly wishlistRepository: WishlistRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
  ) {}

  async execute(input: GetAnonymousReserversInput): Promise<GetAnonymousReserversOutput> {
    const anonymousReservers = new Map<WishlistId, Set<UserId>>(input.wishlistIds.map(id => [id, new Set<UserId>()]));
    if (input.wishlistIds.length === 0) return { anonymousReservers };

    const enabled = await this.featureFlagProvider.isEnabled(
      FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON,
      input.currentUser,
    );
    if (!enabled) return { anonymousReservers };

    const wishlists = (await this.wishlistRepository.findByIds(input.wishlistIds)).filter(
      wishlist => wishlist.mode === WishlistMode.SURPRISE && wishlist.eventIds.length > 0,
    );
    if (wishlists.length === 0) return { anonymousReservers };

    const eventIds = [...new Set(wishlists.flatMap(wishlist => wishlist.eventIds))];
    const participantsByEventId = await this.secretSantaRepository.findStartedParticipantsByEventIds(eventIds);

    for (const wishlist of wishlists) {
      const hidden = anonymousReservers.get(wishlist.id);
      if (!hidden) continue;

      for (const eventId of wishlist.eventIds) {
        const participants = participantsByEventId.get(eventId) ?? [];
        if (!participants.includes(wishlist.ownerId)) continue;

        for (const participant of participants) {
          if (participant !== wishlist.ownerId && participant !== input.currentUser.id) hidden.add(participant);
        }
      }
    }

    return { anonymousReservers };
  }
}
