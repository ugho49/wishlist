import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { User } from '../../../user/domain/model/user.model';
import { UserAddedAsCoOwnerToWishlistEvent } from '../../domain/event/user-added-as-co-owner-to-wishlist.event';
import { Wishlist } from '../../domain/model/wishlist.model';
import { WishlistMode } from '../../domain/wishlist-mode.enum';
import { AddCoOwnerUseCase } from './add-co-owner.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('AddCoOwnerUseCase', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const userRepository = createMock<UserRepository>();
  const eventBus = createMock<EventPublisher>();
  const rateLimiter = createMock<RateLimiter>();

  let useCase: AddCoOwnerUseCase;
  let owner: User;
  let coOwner: User;
  let wishlist: Wishlist;

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    owner = new UserBuilder().withEmail('owner@test.fr').build();
    coOwner = new UserBuilder().withEmail('coowner@test.fr').build();
    wishlist = new WishlistBuilder().withOwner(owner).withMode(WishlistMode.SHARED).build();

    wishlistRepository.lockByIdOrFail.mockResolvedValue(wishlist);
    userRepository.findByIdOrFail.mockResolvedValue(coOwner);

    useCase = new AddCoOwnerUseCase(
      wishlistRepository,
      userRepository,
      transactionManager,
      eventBus,
      rateLimiter,
      new RateLimitConfig(),
    );
  });

  it('should count against the invitations of the day, and stop over the limit', async () => {
    rateLimiter.consume.mockRejectedValueOnce(new BusinessRuleException('RATE_LIMITED', 'Too many requests'));

    await expect(
      useCase.execute({ currentUser: toCurrentUser(owner), wishlistId: wishlist.id, coOwnerId: coOwner.id }),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    expect(rateLimiter.consume).toHaveBeenCalledWith([
      { key: `invitation:user:${owner.id}`, limit: 100, windowSeconds: 86_400 },
    ]);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject an owner whose address is not confirmed', async () => {
    userRepository.findByIdOrFail.mockResolvedValueOnce(new UserBuilder().withUnverifiedEmail().build());

    await expect(
      useCase.execute({ currentUser: toCurrentUser(owner), wishlistId: wishlist.id, coOwnerId: coOwner.id }),
    ).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(rateLimiter.consume).not.toHaveBeenCalled();
    expect(wishlistRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject when the current user is not the owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(coOwner),
        wishlistId: wishlist.id,
        coOwnerId: coOwner.id,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject when the wishlist is private', async () => {
    wishlistRepository.lockByIdOrFail.mockResolvedValueOnce(
      new WishlistBuilder().withOwner(owner).withMode(WishlistMode.SURPRISE).build(),
    );

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: wishlist.id,
        coOwnerId: coOwner.id,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_WISHLIST_MANAGEMENT' });
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when adding the owner as co-owner', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(owner),
        wishlistId: wishlist.id,
        coOwnerId: owner.id,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_WISHLIST_MANAGEMENT' });
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should add the co-owner, persist and publish an event', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(owner),
      wishlistId: wishlist.id,
      coOwnerId: coOwner.id,
    });

    expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
    const savedWishlist = wishlistRepository.save.mock.calls[0]?.[0];
    expect(savedWishlist?.coOwnerId).toBe(coOwner.id);
    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    const publishedEvent = eventBus.publish.mock.calls[0]?.[0] as UserAddedAsCoOwnerToWishlistEvent;
    expect(publishedEvent).toBeInstanceOf(UserAddedAsCoOwnerToWishlistEvent);
    expect(publishedEvent.coOwner).toBe(coOwner);
  });
});
