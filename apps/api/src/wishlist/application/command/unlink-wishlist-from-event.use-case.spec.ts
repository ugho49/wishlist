import type { EventId } from '@wishlist/common';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { WishlistRepository } from '../../domain/wishlist.repository';

import { uuid } from '@wishlist/common';
import { BadRequestException, ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { Wishlist } from '../../domain/wishlist.model';
import { UnlinkWishlistFromEventUseCase } from './unlink-wishlist-from-event.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('UnlinkWishlistFromEventUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const eventRepository = createMock<EventRepository>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: UnlinkWishlistFromEventUseCase;
  let owner: User;
  let coOwner: User;
  let stranger: User;
  let eventId: EventId;
  let otherEventId: EventId;
  let wishlist: Wishlist;

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    owner = new UserBuilder().withEmail('owner@test.fr').build();
    coOwner = new UserBuilder().withEmail('coowner@test.fr').build();
    stranger = new UserBuilder().withEmail('stranger@test.fr').build();
    eventId = uuid() as EventId;
    otherEventId = uuid() as EventId;
    wishlist = new WishlistBuilder()
      .withOwner(owner)
      .withCoOwner(coOwner)
      .withEventIds([eventId, otherEventId])
      .build();

    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);
    eventRepository.findByIdOrFail.mockResolvedValue(new EventBuilder().withCreator(owner).build());

    useCase = new UnlinkWishlistFromEventUseCase(wishlistRepository, eventRepository, transactionManager);
  });

  it('should reject when the current user is neither owner nor co-owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(stranger),
        wishlistId: wishlist.id,
        eventId,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when the wishlist is not linked to the event', async () => {
    const unlinkedEventId = uuid() as EventId;

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: wishlist.id,
        eventId: unlinkedEventId,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should keep the list of a participant in their standalone secret santa', async () => {
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(
      new WishlistBuilder().withOwner(owner).withEventIds([eventId]).build(),
    );
    eventRepository.findByIdOrFail.mockResolvedValueOnce(
      new EventBuilder().withCreator(owner).asStandaloneSecretSanta().build(),
    );

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: wishlist.id,
        eventId,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should unlink the event when the owner requests it', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      eventId,
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.eventIds).toEqual([otherEventId]);
  });

  it('should unlink the event when the co-owner requests it', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(coOwner),
      wishlistId: wishlist.id,
      eventId,
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.isLinkedToEvent(eventId)).toBe(false);
  });

  it('should unlink the only event of a list, private or public', async () => {
    const privateWishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventId]).build();
    const publicWishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventId]).asPublic().build();

    for (const list of [privateWishlist, publicWishlist]) {
      wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(list);
      await useCase.execute({ currentUser: toCurrentUser(owner), wishlistId: list.id, eventId });
    }

    expect(wishlistRepository.save.mock.calls.map(([saved]) => saved.eventIds)).toEqual([[], []]);
  });
});
