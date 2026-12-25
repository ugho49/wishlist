import type { ICurrentUser, UserId, WishlistId } from '@wishlist/common';

import { FeatureFlags } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { type FeatureFlagProvider } from '../../../core/feature-flag/feature-flag.provider';
import { type WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';
import { type WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';
import { RunningDrawParticipants } from '../running-draw-participants';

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
 * list stay anonymous. A reservation made during a draw keeps its secret once the draw is cancelled or the list leaves
 * the event: naming the reserver then would tell who had drawn the owner.
 *
 * Out of the rule: the lists in shared mode, the reservers outside the draw, and the current user's own reservations.
 * Behind the `hide-reserved-by-when-secret-santa-is-on` feature flag, evaluated for the current user. When the flag
 * cannot be read, the reservers stay anonymous.
 */
@Injectable()
export class GetAnonymousReserversUseCase {
  constructor(
    private readonly featureFlagProvider: FeatureFlagProvider,
    private readonly wishlistRepository: WishlistRepository,
    private readonly itemRepository: WishlistItemRepository,
    private readonly runningDrawParticipants: RunningDrawParticipants,
  ) {}

  async execute(input: GetAnonymousReserversInput): Promise<GetAnonymousReserversOutput> {
    const anonymousReservers = new Map<WishlistId, Set<UserId>>(input.wishlistIds.map(id => [id, new Set<UserId>()]));
    if (input.wishlistIds.length === 0) return { anonymousReservers };

    const enabled = await this.featureFlagProvider.isEnabled(
      FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON,
      input.currentUser,
      { whenUnavailable: true },
    );
    if (!enabled) return { anonymousReservers };

    const wishlists = (await this.wishlistRepository.findByIds(input.wishlistIds)).filter(
      wishlist => wishlist.mode === WishlistMode.SURPRISE,
    );
    if (wishlists.length === 0) return { anonymousReservers };

    const [inRunningDraw, reservedDuringDraw] = await Promise.all([
      this.runningDrawParticipants.findForWishlists(wishlists),
      this.itemRepository.findReserversDuringDraw(wishlists.map(wishlist => wishlist.id)),
    ]);

    for (const { id } of wishlists) {
      const hidden = new Set([...(inRunningDraw.get(id) ?? []), ...(reservedDuringDraw.get(id) ?? [])]);
      hidden.delete(input.currentUser.id);
      anonymousReservers.set(id, hidden);
    }

    return { anonymousReservers };
  }
}
