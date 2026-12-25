import type { WishlistId } from '@wishlist/common';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { uuid } from '@wishlist/common';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { WishlistMode } from '../../domain/wishlist-mode.enum';
import { WishlistOccasion } from '../../domain/wishlist-occasion.enum';
import { CreatePublicWishlistUseCase } from './create-public-wishlist.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('CreatePublicWishlistUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const userRepository = createMock<UserRepository>();
  const owner = new UserBuilder().build();

  beforeEach(() => {
    mock.clearAllMocks();
    wishlistRepository.newId.mockReturnValue(uuid() as WishlistId);
    userRepository.findByIdOrFail.mockResolvedValue(owner);
  });

  it('should create a list without an event, open to its link', async () => {
    const wishlist = await new CreatePublicWishlistUseCase(wishlistRepository, userRepository).execute({
      currentUser: toCurrentUser(owner),
      title: 'Léa & Tom',
      occasion: WishlistOccasion.WEDDING,
      occasionDate: '2027-06-12',
      mode: WishlistMode.SHARED,
    });

    expect(wishlist).toMatchObject({
      title: 'Léa & Tom',
      ownerId: owner.id,
      eventIds: [],
      isPublic: true,
      occasion: WishlistOccasion.WEDDING,
      occasionDate: '2027-06-12',
      mode: WishlistMode.SHARED,
    });
    expect(wishlist.publicToken).toBeDefined();
    expect(wishlistRepository.save).toHaveBeenCalledWith(wishlist);
  });
});
