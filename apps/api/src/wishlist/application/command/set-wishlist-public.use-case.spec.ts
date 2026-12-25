import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { SetWishlistPublicUseCase } from './set-wishlist-public.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('SetWishlistPublicUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const useCase = new SetWishlistPublicUseCase(wishlistRepository, transactionManager);
  const owner = new UserBuilder().withEmail('owner@test.fr').build();
  const stranger = new UserBuilder().withEmail('stranger@test.fr').build();

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));
  });

  it('should open the list', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).build();
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(wishlist);

    const result = await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      isPublic: true,
    });

    expect(result.isPublic).toBe(true);
    expect(wishlistRepository.save).toHaveBeenCalledWith(result, expect.anything());
  });

  it('should close the list', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).asPublic().build();
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(wishlist);

    const result = await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      isPublic: false,
    });

    expect(result.isPublic).toBe(false);
    expect(wishlistRepository.save).toHaveBeenCalledWith(result, expect.anything());
  });

  it('should save nothing when the list is already in the wanted state', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).asPublic().build();
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(wishlist);

    await useCase.execute({ currentUser: toCurrentUser(owner), wishlistId: wishlist.id, isPublic: true });

    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject someone who does not manage the list', async () => {
    const wishlist = new WishlistBuilder().withOwner(owner).build();
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(wishlist);

    await expect(
      useCase.execute({ currentUser: toCurrentUser(stranger), wishlistId: wishlist.id, isPublic: true }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });
});
