import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { RenewPublicWishlistLinkUseCase } from './renew-public-wishlist-link.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RenewPublicWishlistLinkUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const useCase = new RenewPublicWishlistLinkUseCase(wishlistRepository, transactionManager);
  const owner = new UserBuilder().withEmail('owner@test.fr').build();
  const stranger = new UserBuilder().withEmail('stranger@test.fr').build();
  const wishlist = new WishlistBuilder().withOwner(owner).asPublic().build();

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));
    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);
  });

  it('should give the list a new link', async () => {
    const result = await useCase.execute({ currentUser: toCurrentUser(owner), wishlistId: wishlist.id });

    expect(result.isPublic).toBe(true);
    expect(result.publicToken).toHaveLength(24);
    expect(result.publicToken).not.toBe(wishlist.publicToken!);
    expect(wishlistRepository.save).toHaveBeenCalledWith(result, expect.anything());
  });

  it('should reject someone who does not manage the list', async () => {
    await expect(useCase.execute({ currentUser: toCurrentUser(stranger), wishlistId: wishlist.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });
});
