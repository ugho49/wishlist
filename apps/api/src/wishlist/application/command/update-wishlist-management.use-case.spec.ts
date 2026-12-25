import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { ForbiddenException, NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { User } from '../../../user/domain/model/user.model';
import { Wishlist } from '../../domain/model/wishlist.model';
import { WishlistMode } from '../../domain/wishlist-mode.enum';
import { UpdateWishlistManagementUseCase } from './update-wishlist-management.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('UpdateWishlistManagementUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const userRepository = createMock<UserRepository>();
  const eventRepository = createMock<EventRepository>();

  let useCase: UpdateWishlistManagementUseCase;
  let admin: User;
  let owner: User;
  let coOwner: User;
  let newOwner: User;
  let wishlist: Wishlist;

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    admin = new UserBuilder().withEmail('admin@test.fr').asAdmin().build();
    owner = new UserBuilder().withEmail('owner@test.fr').build();
    coOwner = new UserBuilder().withEmail('coowner@test.fr').build();
    newOwner = new UserBuilder().withEmail('new-owner@test.fr').build();
    wishlist = new WishlistBuilder().withOwner(owner).withCoOwner(coOwner).withMode(WishlistMode.SHARED).build();

    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);
    userRepository.findByIdOrFail.mockResolvedValue(newOwner);

    eventRepository.findByIds.mockResolvedValue([]);

    useCase = new UpdateWishlistManagementUseCase(
      wishlistRepository,
      userRepository,
      eventRepository,
      transactionManager,
    );
  });

  it('should reject a user who is not an admin, even the owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: wishlist.id,
        management: { ownerId: newOwner.id, mode: WishlistMode.SHARED },
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a co-owner on a list in surprise mode', async () => {
    const promise = useCase.execute({
      currentUser: toCurrentUser(admin),
      wishlistId: wishlist.id,
      management: { ownerId: owner.id, coOwnerId: coOwner.id, mode: WishlistMode.SURPRISE },
    });

    await expect(promise).rejects.toThrow(BusinessRuleException);
    await expect(promise).rejects.toMatchObject({ code: 'INVALID_WISHLIST_MANAGEMENT' });
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject the owner as co-owner', async () => {
    const promise = useCase.execute({
      currentUser: toCurrentUser(admin),
      wishlistId: wishlist.id,
      management: { ownerId: coOwner.id, coOwnerId: coOwner.id, mode: WishlistMode.SHARED },
    });

    await expect(promise).rejects.toThrow(BusinessRuleException);
    await expect(promise).rejects.toMatchObject({ code: 'INVALID_WISHLIST_MANAGEMENT' });
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should keep the list of a standalone secret santa in surprise mode', async () => {
    const event = new EventBuilder().withCreator(owner).asStandaloneSecretSanta().build();
    const ownList = new WishlistBuilder().withOwner(owner).withEventIds([event.id]).build();
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(ownList);
    eventRepository.findByIds.mockResolvedValueOnce([event]);

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(admin),
        wishlistId: ownList.id,
        management: { ownerId: owner.id, mode: WishlistMode.SHARED },
      }),
    ).rejects.toMatchObject({ code: 'SURPRISE_LIST_REQUIRED' });
    expect(eventRepository.findByIds).toHaveBeenCalledWith([event.id], expect.anything());
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject an unknown owner', async () => {
    userRepository.findByIdOrFail.mockRejectedValueOnce(new NotFoundException('User not found'));

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(admin),
        wishlistId: wishlist.id,
        management: { ownerId: newOwner.id, mode: WishlistMode.SHARED },
      }),
    ).rejects.toThrow(NotFoundException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject an unknown co-owner', async () => {
    userRepository.findByIdOrFail
      .mockResolvedValueOnce(newOwner)
      .mockRejectedValueOnce(new NotFoundException('User not found'));

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(admin),
        wishlistId: wishlist.id,
        management: { ownerId: newOwner.id, coOwnerId: coOwner.id, mode: WishlistMode.SHARED },
      }),
    ).rejects.toThrow(NotFoundException);
    expect(userRepository.findByIdOrFail).toHaveBeenNthCalledWith(2, coOwner.id, expect.anything());
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should hand the list to a new owner and keep the co-owner', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(admin),
      wishlistId: wishlist.id,
      management: { ownerId: newOwner.id, coOwnerId: coOwner.id, mode: WishlistMode.SHARED },
    });

    expect(userRepository.findByIdOrFail).toHaveBeenCalledWith(newOwner.id, expect.anything());
    expect(userRepository.findByIdOrFail).toHaveBeenCalledWith(coOwner.id, expect.anything());
    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const saved = wishlistRepository.save.mock.calls[0]?.[0];
    expect(saved).toMatchObject({ ownerId: newOwner.id, coOwnerId: coOwner.id, mode: WishlistMode.SHARED });
  });

  it('should switch to surprise mode once the co-owner is dropped', async () => {
    userRepository.findByIdOrFail.mockResolvedValue(owner);

    await useCase.execute({
      currentUser: toCurrentUser(admin),
      wishlistId: wishlist.id,
      management: { ownerId: owner.id, mode: WishlistMode.SURPRISE },
    });

    expect(userRepository.findByIdOrFail).toHaveBeenCalledTimes(1);
    const saved = wishlistRepository.save.mock.calls[0]?.[0];
    expect(saved?.ownerId).toBe(owner.id);
    expect(saved?.coOwnerId).toBeUndefined();
    expect(saved?.mode).toBe(WishlistMode.SURPRISE);
  });
});
