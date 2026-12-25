import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { Wishlist } from '../../domain/model/wishlist.model';
import { WishlistOccasion } from '../../domain/wishlist-occasion.enum';
import { UpdateWishlistUseCase } from './update-wishlist.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('UpdateWishlistUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: UpdateWishlistUseCase;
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

    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);

    useCase = new UpdateWishlistUseCase(wishlistRepository, transactionManager);
  });

  it('should reject when the current user is neither owner nor co-owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(stranger),
        wishlistId: wishlist.id,
        updateWishlist: { title: 'Nouveau titre' },
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should update the wishlist when the owner requests it', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      updateWishlist: { title: 'Nouveau titre', description: 'Une description' },
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.title).toBe('Nouveau titre');
    expect(savedWishlist?.description).toBe('Une description');
  });

  it('should only touch what is given', async () => {
    const described = wishlist.update({ description: 'Une description' });
    wishlistRepository.lockByIdOrFail.mockResolvedValue(described);

    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      updateWishlist: { occasionDate: '2027-06-12' },
    });
    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      updateWishlist: { description: null },
    });

    const [untouched, cleared] = wishlistRepository.save.mock.calls.map(([saved]) => saved);
    expect(untouched).toMatchObject({ title: wishlist.title, description: 'Une description' });
    expect(cleared).toMatchObject({ title: wishlist.title, description: undefined });
  });

  it('should update the wishlist when the co-owner requests it', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(coOwner),
      wishlistId: wishlist.id,
      updateWishlist: { title: 'Titre co-owner' },
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.title).toBe('Titre co-owner');
  });

  it('should update the wishlist when an admin requests it', async () => {
    const admin = new UserBuilder().withEmail('admin@test.fr').asAdmin().build();

    await useCase.execute({
      currentUser: toCurrentUser(admin),
      wishlistId: wishlist.id,
      updateWishlist: { title: 'Titre admin' },
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.title).toBe('Titre admin');
  });

  it('should change the occasion only when it is given, and remove it when null', async () => {
    const execute = async (
      current: Wishlist,
      changes: { occasion?: WishlistOccasion | null; occasionDate?: string | null },
    ) => {
      wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(current);
      await useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: current.id,
        updateWishlist: { title: 'Titre', ...changes },
      });
      return wishlistRepository.save.mock.calls.at(-1)![0];
    };

    const set = await execute(wishlist, { occasion: WishlistOccasion.WEDDING, occasionDate: '2027-06-12' });
    expect(set).toMatchObject({ occasion: WishlistOccasion.WEDDING, occasionDate: '2027-06-12' });

    const untouched = await execute(set, {});
    expect(untouched).toMatchObject({ occasion: WishlistOccasion.WEDDING, occasionDate: '2027-06-12' });

    const cleared = await execute(untouched, { occasionDate: null });
    expect(cleared.occasion).toBe(WishlistOccasion.WEDDING);
    expect(cleared.occasionDate).toBeUndefined();
  });
});
