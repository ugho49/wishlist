import type { WishlistItemRepository } from '../../../item/domain/repository/wishlist-item.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { NotFoundException } from '@znight/http';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { WishlistItemBuilder } from '../../../../test-utils/builders/wishlist-item.builder';
import { createMock } from '../../../../test-utils/mocks';
import { WishlistMode } from '../../domain/wishlist-mode.enum';
import { GetPublicWishlistUseCase } from './get-public-wishlist.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetPublicWishlistUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const itemRepository = createMock<WishlistItemRepository>();
  const userRepository = createMock<UserRepository>();
  const useCase = new GetPublicWishlistUseCase(wishlistRepository, itemRepository, userRepository);

  const owner = new UserBuilder().withEmail('owner@test.fr').build();
  const guest = new UserBuilder().withEmail('guest@test.fr').build();
  const token = 'token';

  const given = (mode: WishlistMode) => {
    const wishlist = new WishlistBuilder().withOwner(owner).withMode(mode).asPublic().build();
    const item = () => new WishlistItemBuilder().withWishlistId(wishlist.id);

    wishlistRepository.findByPublicToken.mockResolvedValue(wishlist);
    userRepository.findByIds.mockResolvedValue([owner]);
    itemRepository.findByWishlist.mockResolvedValue([
      item().withName('Libre').build(),
      item().withName('Réservé').takenBy(guest).build(),
      item().withName('Suggéré').asSuggested().build(),
    ]);

    return wishlist;
  };

  beforeEach(() => mock.clearAllMocks());

  it('should reject an unknown link', async () => {
    wishlistRepository.findByPublicToken.mockResolvedValueOnce(undefined);

    await expect(useCase.execute({ token })).rejects.toThrow(NotFoundException);
  });

  it('should show a visitor what is reserved on a shared list, never by whom, and not the suggested items', async () => {
    given(WishlistMode.SHARED);

    const result = await useCase.execute({ token });

    expect(result.ownerNames).toEqual([owner.firstName]);
    expect(result.managedWishlistId).toBeUndefined();
    expect(result.items).toMatchObject([
      { name: 'Libre', isReserved: false, isReservedByMe: false },
      { name: 'Réservé', isReserved: true, isReservedByMe: false },
    ]);
    expect(JSON.stringify(result)).not.toContain(guest.id);
  });

  it('should hide the reservations of a surprise list from a visitor, who may be its owner signed out', async () => {
    given(WishlistMode.SURPRISE);

    const result = await useCase.execute({ token });

    expect(result.reservationsHidden).toBe(true);
    expect(result.items).toMatchObject([
      { name: 'Libre', isReserved: false },
      { name: 'Réservé', isReserved: false },
    ]);
  });

  it('should tell a guest which items they reserved', async () => {
    given(WishlistMode.SURPRISE);

    const result = await useCase.execute({ token, viewerId: guest.id });

    expect(result.items[1]).toMatchObject({ isReserved: true, isReservedByMe: true });
    expect(result.reservationsHidden).toBe(false);
  });

  it('should hide the reservations from the managers of a list in surprise mode', async () => {
    const wishlist = given(WishlistMode.SURPRISE);

    const result = await useCase.execute({ token, viewerId: owner.id });

    expect(result.managedWishlistId).toBe(wishlist.id);
    expect(result.reservationsHidden).toBe(true);
    expect(result.items.some(item => item.isReserved)).toBe(false);
  });

  it('should show the reservations to the managers of a list in shared mode', async () => {
    given(WishlistMode.SHARED);

    const result = await useCase.execute({ token, viewerId: owner.id });

    expect(result.reservationsHidden).toBe(false);
    expect(result.items[1]).toMatchObject({ isReserved: true });
  });
});
