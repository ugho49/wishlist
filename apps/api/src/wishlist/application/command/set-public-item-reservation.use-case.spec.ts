import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistItemRepository } from '../../../item/domain/repository/wishlist-item.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { type ItemId, uuid } from '@wishlist/common';
import { ForbiddenException, NotFoundException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { WishlistItemBuilder } from '../../../../test-utils/builders/wishlist-item.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { RunningDrawParticipants } from '../../../item/application/running-draw-participants';
import { User } from '../../../user/domain/model/user.model';
import { SetPublicItemReservationUseCase } from './set-public-item-reservation.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('SetPublicItemReservationUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const itemRepository = createMock<WishlistItemRepository>();
  const userRepository = createMock<UserRepository>();
  const runningDrawParticipants = createMock<RunningDrawParticipants>();
  const transactionManager = createMock<TransactionManager>();
  const useCase = new SetPublicItemReservationUseCase(
    wishlistRepository,
    itemRepository,
    userRepository,
    runningDrawParticipants,
    transactionManager,
  );

  const owner = new UserBuilder().withEmail('owner@test.fr').build();
  const guest = new UserBuilder().withEmail('guest@test.fr').build();
  const other = new UserBuilder().withEmail('other@test.fr').build();
  const wishlist = new WishlistBuilder().withOwner(owner).asPublic().build();
  const anyItemId = uuid() as ItemId;
  const itemBuilder = () => new WishlistItemBuilder().withWishlistId(wishlist.id);

  const execute = (params: { item: ReturnType<WishlistItemBuilder['build']>; reserved: boolean; user?: User }) => {
    itemRepository.lockByIdOrFail.mockResolvedValueOnce(params.item);
    return useCase.execute({
      currentUser: toCurrentUser(params.user ?? guest),
      token: 'token',
      itemId: params.item.id,
      reserved: params.reserved,
    });
  };

  beforeEach(() => {
    mock.clearAllMocks();
    wishlistRepository.findByPublicToken.mockResolvedValue(wishlist);
    userRepository.findByIdOrFail.mockResolvedValue(guest);
    runningDrawParticipants.includes.mockResolvedValue(false);
    itemRepository.countReservedByUser.mockResolvedValue(0);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));
  });

  it('should reserve a free item', async () => {
    const result = await execute({ item: itemBuilder().build(), reserved: true });

    expect(result).toMatchObject({ isReserved: true, isReservedByMe: true });
    expect(itemRepository.saveReservation.mock.calls[0]?.[0].item.isTakenBy(guest.id)).toBe(true);
  });

  it('should remember a reservation made during a draw they share with the owner', async () => {
    runningDrawParticipants.includes.mockResolvedValueOnce(true);

    await execute({ item: itemBuilder().build(), reserved: true });

    expect(itemRepository.saveReservation.mock.calls[0]?.[0].item.takers[0]?.madeDuringDraw).toBe(true);
  });

  it('should change nothing when the same reservation is asked again', async () => {
    const result = await execute({ item: itemBuilder().takenBy(guest).build(), reserved: true });

    expect(result.isReservedByMe).toBe(true);
    expect(itemRepository.saveReservation).not.toHaveBeenCalled();
  });

  it('should ask for a verified email', async () => {
    userRepository.findByIdOrFail.mockResolvedValueOnce(
      new UserBuilder().withEmail('guest@test.fr').withUnverifiedEmail().build(),
    );

    await expect(
      useCase.execute({ currentUser: toCurrentUser(guest), token: 'token', itemId: anyItemId, reserved: true }),
    ).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(itemRepository.saveReservation).not.toHaveBeenCalled();
  });

  it('should not let one person reserve the whole list', async () => {
    itemRepository.countReservedByUser.mockResolvedValue(9);
    await expect(execute({ item: itemBuilder().build(), reserved: true })).resolves.toMatchObject({ isReserved: true });

    itemRepository.countReservedByUser.mockResolvedValue(10);
    await expect(execute({ item: itemBuilder().build(), reserved: true })).rejects.toMatchObject({
      code: 'TOO_MANY_RESERVATIONS',
    });
    expect(userRepository.lockById).toHaveBeenCalledTimes(2);
    expect(itemRepository.saveReservation).toHaveBeenCalledTimes(1);

    // What they already have stays theirs, and can be given back
    const mine = itemBuilder().takenBy(guest).build();
    await expect(execute({ item: mine, reserved: true })).resolves.toMatchObject({ isReservedByMe: true });
    await expect(execute({ item: mine, reserved: false })).resolves.toMatchObject({ isReserved: false });
  });

  it('should give the item back', async () => {
    const result = await execute({ item: itemBuilder().takenBy(guest).build(), reserved: false });

    expect(result).toMatchObject({ isReserved: false, isReservedByMe: false });
    expect(itemRepository.saveReservation).toHaveBeenCalledTimes(1);
  });

  it('should leave the reservation of someone else alone', async () => {
    const result = await execute({ item: itemBuilder().takenBy(other).build(), reserved: false });

    expect(result).toMatchObject({ isReserved: true, isReservedByMe: false });
    expect(itemRepository.saveReservation).not.toHaveBeenCalled();
  });

  it('should reject an item reserved by someone else', async () => {
    await expect(execute({ item: itemBuilder().takenBy(other).build(), reserved: true })).rejects.toThrow(
      BusinessRuleException,
    );
    expect(itemRepository.saveReservation).not.toHaveBeenCalled();
  });

  it('should reject the managers of a list in surprise mode', async () => {
    await expect(execute({ item: itemBuilder().build(), reserved: true, user: owner })).rejects.toThrow(
      ForbiddenException,
    );
    itemRepository.lockByIdOrFail.mockReset();
  });

  it('should not find a suggested item, nor the item of another list', async () => {
    await expect(execute({ item: itemBuilder().asSuggested().build(), reserved: true })).rejects.toThrow(
      NotFoundException,
    );
    await expect(execute({ item: new WishlistItemBuilder().build(), reserved: true })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should not find a list which is not public', async () => {
    wishlistRepository.findByPublicToken.mockResolvedValueOnce(undefined);

    await expect(execute({ item: itemBuilder().build(), reserved: true })).rejects.toThrow(NotFoundException);
  });
});
