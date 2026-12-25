import type { EventId, UserId } from '@wishlist/common';
import type { FeatureFlagProvider } from '../../../core/feature-flag/feature-flag.provider';
import type { SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import type { User } from '../../../user/domain/model/user.model';
import type { WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';
import type { WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';

import { FeatureFlags, uuid } from '@wishlist/common';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';
import { RunningDrawParticipants } from '../running-draw-participants';
import { GetAnonymousReserversUseCase } from './get-anonymous-reservers.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetAnonymousReserversUseCase', () => {
  const featureFlagProvider = createMock<FeatureFlagProvider>();
  const wishlistRepository = createMock<WishlistRepository>();
  const itemRepository = createMock<WishlistItemRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();

  let useCase: GetAnonymousReserversUseCase;
  let owner: User;
  let viewer: User;
  let santa: User;
  let eventA: EventId;
  let eventB: EventId;
  let eventC: EventId;

  const ids = (set: Set<UserId> | undefined) => [...(set ?? [])].toSorted((a, b) => a.localeCompare(b));

  beforeEach(() => {
    mock.clearAllMocks();
    owner = new UserBuilder().withEmail('owner@test.fr').build();
    viewer = new UserBuilder().withEmail('viewer@test.fr').build();
    santa = new UserBuilder().withEmail('santa@test.fr').build();
    eventA = uuid() as EventId;
    eventB = uuid() as EventId;
    eventC = uuid() as EventId;

    featureFlagProvider.isEnabled.mockResolvedValue(true);
    secretSantaRepository.findStartedParticipantsByEventIds.mockResolvedValue(new Map());
    itemRepository.findReserversDuringDraw.mockResolvedValue(new Map());

    useCase = new GetAnonymousReserversUseCase(
      featureFlagProvider,
      wishlistRepository,
      itemRepository,
      new RunningDrawParticipants(secretSantaRepository),
    );
  });

  it('should hide the participants of a started draw the owner takes part in', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventA]).build();
    wishlistRepository.findByIds.mockResolvedValueOnce([wishlist]);
    secretSantaRepository.findStartedParticipantsByEventIds.mockResolvedValueOnce(
      new Map([[eventA, [owner.id, viewer.id, santa.id]]]),
    );

    const { anonymousReservers } = await useCase.execute({
      currentUser: toCurrentUser(viewer),
      wishlistIds: [wishlist.id],
    });

    expect(ids(anonymousReservers.get(wishlist.id))).toEqual([santa.id]);
    expect(featureFlagProvider.isEnabled).toHaveBeenCalledWith(
      FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON,
      toCurrentUser(viewer),
      { whenUnavailable: true },
    );
    expect(secretSantaRepository.findStartedParticipantsByEventIds).toHaveBeenCalledWith([eventA]);
  });

  it('should never hide the current user', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventA]).build();
    wishlistRepository.findByIds.mockResolvedValueOnce([wishlist]);
    secretSantaRepository.findStartedParticipantsByEventIds.mockResolvedValueOnce(
      new Map([[eventA, [owner.id, santa.id]]]),
    );

    const { anonymousReservers } = await useCase.execute({
      currentUser: toCurrentUser(santa),
      wishlistIds: [wishlist.id],
    });

    expect(ids(anonymousReservers.get(wishlist.id))).toEqual([]);
  });

  it('should hide the participants of every started draw of the list events, and only those', async () => {
    const fromB = new UserBuilder().withEmail('from-b@test.fr').build();
    const fromC = new UserBuilder().withEmail('from-c@test.fr').build();
    const wishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventA, eventB, eventC]).build();
    wishlistRepository.findByIds.mockResolvedValueOnce([wishlist]);
    // C has no started Secret Santa: its attendees are not in the map
    secretSantaRepository.findStartedParticipantsByEventIds.mockResolvedValueOnce(
      new Map([
        [eventA, [owner.id, santa.id]],
        [eventB, [owner.id, fromB.id]],
      ]),
    );

    const { anonymousReservers } = await useCase.execute({
      currentUser: toCurrentUser(viewer),
      wishlistIds: [wishlist.id],
    });

    expect(ids(anonymousReservers.get(wishlist.id))).toEqual(
      [santa.id, fromB.id].toSorted((a, b) => a.localeCompare(b)),
    );
    expect(anonymousReservers.get(wishlist.id)?.has(fromC.id)).toBe(false);
  });

  it('should keep hiding who reserved during a draw once it is cancelled, even on a list without event left', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).build();
    wishlistRepository.findByIds.mockResolvedValue([wishlist]);
    itemRepository.findReserversDuringDraw.mockResolvedValue(new Map([[wishlist.id, [santa.id]]]));

    const asViewer = await useCase.execute({ currentUser: toCurrentUser(viewer), wishlistIds: [wishlist.id] });
    const asSanta = await useCase.execute({ currentUser: toCurrentUser(santa), wishlistIds: [wishlist.id] });

    expect(ids(asViewer.anonymousReservers.get(wishlist.id))).toEqual([santa.id]);
    expect(ids(asSanta.anonymousReservers.get(wishlist.id))).toEqual([]);
  });

  it('should not hide anyone when the owner is not in the draw', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventA]).build();
    wishlistRepository.findByIds.mockResolvedValueOnce([wishlist]);
    secretSantaRepository.findStartedParticipantsByEventIds.mockResolvedValueOnce(
      new Map([[eventA, [viewer.id, santa.id]]]),
    );

    const { anonymousReservers } = await useCase.execute({
      currentUser: toCurrentUser(viewer),
      wishlistIds: [wishlist.id],
    });

    expect(ids(anonymousReservers.get(wishlist.id))).toEqual([]);
  });

  it('should not hide anyone on a list in shared mode', async () => {
    const wishlist = new WishlistBuilder()
      .withOwner(owner)
      .withMode(WishlistMode.SHARED)
      .withEventIds([eventA])
      .build();
    wishlistRepository.findByIds.mockResolvedValueOnce([wishlist]);

    const { anonymousReservers } = await useCase.execute({
      currentUser: toCurrentUser(viewer),
      wishlistIds: [wishlist.id],
    });

    expect(ids(anonymousReservers.get(wishlist.id))).toEqual([]);
    expect(secretSantaRepository.findStartedParticipantsByEventIds).not.toHaveBeenCalled();
  });

  it('should not hide anyone when the feature flag is off', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventA]).build();
    featureFlagProvider.isEnabled.mockResolvedValueOnce(false);

    const { anonymousReservers } = await useCase.execute({
      currentUser: toCurrentUser(viewer),
      wishlistIds: [wishlist.id],
    });

    expect(ids(anonymousReservers.get(wishlist.id))).toEqual([]);
    expect(wishlistRepository.findByIds).not.toHaveBeenCalled();
    expect(secretSantaRepository.findStartedParticipantsByEventIds).not.toHaveBeenCalled();
  });

  it('should return an empty set for every requested list, even unknown ones', async () => {
    const unknownWishlist = new WishlistBuilder().build();
    wishlistRepository.findByIds.mockResolvedValueOnce([]);

    const { anonymousReservers } = await useCase.execute({
      currentUser: toCurrentUser(viewer),
      wishlistIds: [unknownWishlist.id],
    });

    expect(ids(anonymousReservers.get(unknownWishlist.id))).toEqual([]);
    expect(secretSantaRepository.findStartedParticipantsByEventIds).not.toHaveBeenCalled();
  });

  it('should not evaluate the feature flag without list', async () => {
    const { anonymousReservers } = await useCase.execute({ currentUser: toCurrentUser(viewer), wishlistIds: [] });

    expect(anonymousReservers.size).toBe(0);
    expect(featureFlagProvider.isEnabled).not.toHaveBeenCalled();
  });
});
