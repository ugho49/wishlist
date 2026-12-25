import type { EventId } from '@wishlist/common';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { MAX_EVENTS_BY_LIST, uuid } from '@wishlist/common';
import { ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { Event } from '../../../event/domain/model/event.model';
import { User } from '../../../user/domain/model/user.model';
import { Wishlist } from '../../domain/model/wishlist.model';
import { WishlistMode } from '../../domain/wishlist-mode.enum';
import { LinkWishlistToEventUseCase } from './link-wishlist-to-event.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('LinkWishlistToEventUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const eventRepository = createMock<EventRepository>();

  let useCase: LinkWishlistToEventUseCase;
  let owner: User;
  let coOwner: User;
  let stranger: User;
  let wishlist: Wishlist;
  let event: Event;

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    owner = new UserBuilder().withEmail('owner@test.fr').build();
    coOwner = new UserBuilder().withEmail('coowner@test.fr').build();
    stranger = new UserBuilder().withEmail('stranger@test.fr').build();
    wishlist = new WishlistBuilder().withOwner(owner).withCoOwner(coOwner).build();
    event = new EventBuilder().withCreator(owner).withAttendee(coOwner).build();

    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);
    eventRepository.lockByIdOrFail.mockResolvedValue(event);

    useCase = new LinkWishlistToEventUseCase(wishlistRepository, eventRepository, transactionManager);
  });

  it('should reject when the current user is neither owner nor co-owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(stranger),
        wishlistId: wishlist.id,
        eventId: event.id,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when the current user cannot add a wishlist to the event', async () => {
    eventRepository.lockByIdOrFail.mockResolvedValueOnce(new EventBuilder().withCreator(stranger).build());

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: wishlist.id,
        eventId: event.id,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when the wishlist is already linked to the maximum number of events', async () => {
    const eventIds = Array.from({ length: MAX_EVENTS_BY_LIST }, () => uuid() as EventId);
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(
      new WishlistBuilder().withOwner(owner).withEventIds(eventIds).build(),
    );

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: wishlist.id,
        eventId: event.id,
      }),
    ).rejects.toMatchObject({ code: 'TOO_MANY_EVENTS' });
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a list in shared mode when the event is a standalone secret santa', async () => {
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(
      new WishlistBuilder().withOwner(owner).withMode(WishlistMode.SHARED).build(),
    );
    eventRepository.lockByIdOrFail.mockResolvedValueOnce(
      new EventBuilder().withCreator(owner).asStandaloneSecretSanta().build(),
    );

    await expect(
      useCase.execute({ currentUser: toCurrentUser(owner), wishlistId: wishlist.id, eventId: event.id }),
    ).rejects.toMatchObject({ code: 'SURPRISE_LIST_REQUIRED' });
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should change nothing when the wishlist is already linked to the event, even to the maximum number of them', async () => {
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(
      new WishlistBuilder()
        .withOwner(owner)
        .withEventIds([event.id, ...Array.from({ length: MAX_EVENTS_BY_LIST - 1 }, () => uuid() as EventId)])
        .build(),
    );

    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      eventId: event.id,
    });

    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should link the event when the owner requests it', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      eventId: event.id,
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.eventIds).toContain(event.id);
  });

  it('should link the event when the co-owner requests it', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(coOwner),
      wishlistId: wishlist.id,
      eventId: event.id,
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.eventIds).toContain(event.id);
  });
});
