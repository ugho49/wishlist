import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { Wishlist } from '../../domain/model/wishlist.model';
import { RemoveCoOwnerUseCase } from './remove-co-owner.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RemoveCoOwnerUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: RemoveCoOwnerUseCase;
  let owner: User;
  let coOwner: User;
  let wishlist: Wishlist;

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    owner = new UserBuilder().withEmail('owner@test.fr').build();
    coOwner = new UserBuilder().withEmail('coowner@test.fr').build();
    wishlist = new WishlistBuilder().withOwner(owner).withCoOwner(coOwner).build();

    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);

    useCase = new RemoveCoOwnerUseCase(wishlistRepository, transactionManager);
  });

  it('should reject when the current user is not the owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(coOwner),
        wishlistId: wishlist.id,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should remove the co-owner and persist the wishlist', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.coOwnerId).toBeUndefined();
  });

  it('should remove the co-owner when an admin requests it', async () => {
    const admin = new UserBuilder().withEmail('admin@test.fr').asAdmin().build();

    await useCase.execute({
      currentUser: toCurrentUser(admin),
      wishlistId: wishlist.id,
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.coOwnerId).toBeUndefined();
  });
});
