import type { BucketService } from '../../../core/bucket/bucket.service';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { Wishlist } from '../../domain/model/wishlist.model';
import { RemoveWishlistLogoUseCase } from './remove-wishlist-logo.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RemoveWishlistLogoUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const bucketService = createMock<BucketService>();

  let useCase: RemoveWishlistLogoUseCase;
  let owner: User;
  let coOwner: User;
  let stranger: User;
  let wishlist: Wishlist;

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    owner = new UserBuilder().withEmail('owner@test.fr').build();
    coOwner = new UserBuilder().withEmail('coowner@test.fr').build();
    stranger = new UserBuilder().withEmail('stranger@test.fr').build();
    wishlist = new WishlistBuilder().withOwner(owner).withCoOwner(coOwner).build();

    wishlistRepository.findByIdOrFail.mockResolvedValue(wishlist);
    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);
    bucketService.getLogoDestination.mockReturnValue(`pictures/wishlists/${wishlist.id}/logo`);

    useCase = new RemoveWishlistLogoUseCase(wishlistRepository, bucketService, transactionManager);
  });

  it('should reject when the current user is neither owner nor co-owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(stranger),
        wishlistId: wishlist.id,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(bucketService.removeIfExist).not.toHaveBeenCalled();
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should remove the logo from the bucket and persist an empty url', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
    });

    expect(bucketService.removeIfExist).toHaveBeenCalledWith({
      destination: `pictures/wishlists/${wishlist.id}/logo`,
    });
    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.logoUrl).toBeUndefined();
  });

  it('should allow the co-owner to remove the logo', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(coOwner),
      wishlistId: wishlist.id,
    });

    expect(bucketService.removeIfExist).toHaveBeenCalledTimes(1);
    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
  });

  it('should allow an admin to remove the logo', async () => {
    const admin = new UserBuilder().withEmail('admin@test.fr').asAdmin().build();

    await useCase.execute({
      currentUser: toCurrentUser(admin),
      wishlistId: wishlist.id,
    });

    expect(bucketService.removeIfExist).toHaveBeenCalledTimes(1);
    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
  });
});
