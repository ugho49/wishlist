import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';
import type { WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';

import { ForbiddenException, NotFoundException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { WishlistItemBuilder } from '../../../../test-utils/builders/wishlist-item.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { Wishlist } from '../../../wishlist/domain/model/wishlist.model';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';
import { WishlistItem } from '../../domain/model/wishlist-item.model';
import { RunningDrawParticipants } from '../running-draw-participants';
import { ToggleItemUseCase } from './toggle-item.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('ToggleItemUseCase', () => {
  const itemRepository = createMock<WishlistItemRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const userRepository = createMock<UserRepository>();
  const runningDrawParticipants = createMock<RunningDrawParticipants>();

  let useCase: ToggleItemUseCase;
  let owner: User;
  let participant: User;
  let wishlist: Wishlist;
  let item: WishlistItem;

  beforeEach(() => {
    mock.clearAllMocks();

    owner = new UserBuilder().withEmail('owner@test.fr').build();
    participant = new UserBuilder().withEmail('participant@test.fr').build();
    wishlist = new WishlistBuilder().withOwner(owner).withMode(WishlistMode.SURPRISE).build();
    item = new WishlistItemBuilder().withWishlistId(wishlist.id).build();

    itemRepository.findByIdOrFail.mockImplementation(async () => item);
    itemRepository.lockByIdOrFail.mockImplementation(async () => item);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));
    wishlistRepository.hasAccess.mockResolvedValue(true);
    wishlistRepository.findByIdOrFail.mockResolvedValue(wishlist);
    userRepository.findByIdOrFail.mockResolvedValue(participant);
    runningDrawParticipants.includes.mockResolvedValue(false);

    useCase = new ToggleItemUseCase(
      itemRepository,
      wishlistRepository,
      userRepository,
      runningDrawParticipants,
      transactionManager,
    );
  });

  it('should reject when the user has no access to the wishlist', async () => {
    wishlistRepository.hasAccess.mockResolvedValueOnce(false);

    await expect(useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(itemRepository.saveReservation).not.toHaveBeenCalled();
    expect(wishlistRepository.findByIdOrFail).not.toHaveBeenCalled();
  });

  describe('when the current user is a participant', () => {
    it('should check an item that is not yet taken by them', async () => {
      const result = await useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id });

      expect(result.takers).toHaveLength(1);
      expect(result.takers[0]?.userId).toBe(participant.id);
      expect(result.takers[0]?.madeDuringDraw).toBe(false);
      expect(itemRepository.saveReservation).toHaveBeenCalledTimes(1);
    });

    it('should remember a reservation made during a draw they share with the owner', async () => {
      runningDrawParticipants.includes.mockResolvedValueOnce(true);

      const result = await useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id });

      expect(result.takers[0]?.madeDuringDraw).toBe(true);
      expect(runningDrawParticipants.includes).toHaveBeenCalledWith({ wishlist, userId: participant.id });
    });

    it('should uncheck an item already taken by them', async () => {
      item = new WishlistItemBuilder().withWishlistId(wishlist.id).takenBy(participant).build();

      const result = await useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id });

      expect(result.takers).toEqual([]);
      expect(itemRepository.saveReservation).toHaveBeenCalledTimes(1);
    });

    it('should keep a reservation already made, when the wanted state is given', async () => {
      item = new WishlistItemBuilder().withWishlistId(wishlist.id).takenBy(participant).build();

      const result = await useCase.execute({
        currentUser: toCurrentUser(participant),
        itemId: item.id,
        reserved: true,
      });

      expect(result.takers).toEqual(item.takers);
    });

    it('should not reserve an item already given back, when the wanted state is given', async () => {
      const result = await useCase.execute({
        currentUser: toCurrentUser(participant),
        itemId: item.id,
        reserved: false,
      });

      expect(result.takers).toEqual([]);
    });

    it('should join an item already taken by someone else', async () => {
      const otherTaker = new UserBuilder().withEmail('other@test.fr').build();
      item = new WishlistItemBuilder().withWishlistId(wishlist.id).takenBy(otherTaker).build();

      const result = await useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id });

      expect(result.takers.map(taker => taker.userId).toSorted()).toEqual([otherTaker.id, participant.id].toSorted());
      expect(itemRepository.saveReservation).toHaveBeenCalledTimes(1);
    });
  });

  describe('when the current user is the owner of a list in surprise mode', () => {
    it('should reject checking their own items', async () => {
      await expect(useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id })).rejects.toThrow(
        ForbiddenException,
      );
      expect(itemRepository.saveReservation).not.toHaveBeenCalled();
    });

    it('should reject unchecking their own items', async () => {
      item = new WishlistItemBuilder().withWishlistId(wishlist.id).takenBy(owner).build();

      await expect(useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id })).rejects.toThrow(
        ForbiddenException,
      );
      expect(itemRepository.saveReservation).not.toHaveBeenCalled();
    });

    it('should hide suggested items when checking', async () => {
      item = new WishlistItemBuilder().withWishlistId(wishlist.id).asSuggested().build();

      await expect(useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id })).rejects.toThrow(
        NotFoundException,
      );
      expect(itemRepository.saveReservation).not.toHaveBeenCalled();
    });

    it('should hide suggested items when unchecking', async () => {
      item = new WishlistItemBuilder().withWishlistId(wishlist.id).asSuggested().takenBy(owner).build();

      await expect(useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id })).rejects.toThrow(
        NotFoundException,
      );
      expect(itemRepository.saveReservation).not.toHaveBeenCalled();
    });
  });

  describe('when the current user is the owner of a list in shared mode', () => {
    it('should allow checking their own items', async () => {
      const sharedWishlist = new WishlistBuilder().withOwner(owner).withMode(WishlistMode.SHARED).build();
      wishlistRepository.findByIdOrFail.mockResolvedValueOnce(sharedWishlist);
      userRepository.findByIdOrFail.mockResolvedValueOnce(owner);

      const result = await useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id });

      expect(result.takers).toHaveLength(1);
      expect(result.takers[0]?.userId).toBe(owner.id);
      expect(itemRepository.saveReservation).toHaveBeenCalledTimes(1);
    });
  });
});
