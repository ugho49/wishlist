import type { TransactionManager } from '../../../core/database/transaction-manager';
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
import { DeleteItemUseCase } from './delete-item.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('DeleteItemUseCase', () => {
  const itemRepository = createMock<WishlistItemRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: DeleteItemUseCase;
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

    useCase = new DeleteItemUseCase(itemRepository, wishlistRepository, transactionManager);
  });

  it('should reject when the user has no access to the wishlist', async () => {
    wishlistRepository.hasAccess.mockResolvedValueOnce(false);

    await expect(useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(itemRepository.delete).not.toHaveBeenCalled();
    expect(itemRepository.save).not.toHaveBeenCalled();
  });

  it('should not find a suggested item for the owner of a list in surprise mode, like an item already gone', async () => {
    item = new WishlistItemBuilder().withWishlistId(wishlist.id).asSuggested().build();

    await expect(useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id })).rejects.toThrow(
      NotFoundException,
    );
    expect(itemRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject when a suggested item is already taken by someone else', async () => {
    item = new WishlistItemBuilder().withWishlistId(wishlist.id).asSuggested().takenBy(owner).build();

    await expect(useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id })).rejects.toMatchObject({
      code: 'ITEM_ALREADY_RESERVED',
    });
    expect(itemRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject when a participant tries to delete a non-suggested item', async () => {
    await expect(useCase.execute({ currentUser: toCurrentUser(participant), itemId: item.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(itemRepository.delete).not.toHaveBeenCalled();
  });

  it('should convert a taken non-suggested item to suggested instead of deleting it', async () => {
    item = new WishlistItemBuilder().withWishlistId(wishlist.id).takenBy(participant).build();

    await useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id });

    expect(itemRepository.delete).not.toHaveBeenCalled();
    expect(itemRepository.save).toHaveBeenCalledTimes(1);
    const savedItem = itemRepository.save.mock.calls[0]?.[0];
    expect(savedItem?.isSuggested).toBe(true);
  });

  it('should delete a non-suggested item that is not taken when the owner requests it', async () => {
    await useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id });

    expect(itemRepository.delete).toHaveBeenCalledWith(item.id, expect.anything());
    expect(itemRepository.save).not.toHaveBeenCalled();
  });

  it('should delete a suggested item taken by the current participant', async () => {
    const suggestedItem = new WishlistItemBuilder()
      .withWishlistId(wishlist.id)
      .asSuggested()
      .takenBy(participant)
      .build();
    item = suggestedItem;

    await useCase.execute({ currentUser: toCurrentUser(participant), itemId: suggestedItem.id });

    expect(itemRepository.delete).toHaveBeenCalledWith(suggestedItem.id, expect.anything());
  });
});
