import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { WishlistRepository } from '../../domain/wishlist.repository';

import { type ICurrentUser, type UserId, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { BadRequestException, ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { invitationRateLimitRule } from '../../../event/application/invitation-rate-limit';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { UserAddedAsCoOwnerToWishlistEvent } from '../../domain/event/user-added-as-co-owner-to-wishlist.event';

export type AddCoOwnerInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  coOwnerId: UserId;
};

@Injectable()
export class AddCoOwnerUseCase {
  private readonly logger = getLogger(AddCoOwnerUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly userRepository: UserRepository,
    private readonly eventBus: EventPublisher,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
  ) {}

  async execute(command: AddCoOwnerInput): Promise<void> {
    this.logger.info('Add co-owner request received', { command });
    const wishlist = await this.wishlistRepository.findByIdOrFail(command.wishlistId);

    // Only the owner can add a co-owner
    if (!wishlist.isOwner(command.currentUser.id)) {
      throw new ForbiddenException('Only the owner can add a co-owner');
    }

    // A list in surprise mode is for its owner only
    if (!wishlist.canHaveCoOwner()) {
      throw new BadRequestException('Cannot add a co-owner to a list in surprise mode');
    }

    // Cannot add the owner as co-owner
    if (wishlist.isOwner(command.coOwnerId)) {
      throw new BadRequestException('Cannot add the owner as co-owner');
    }

    // Fetch the co-owner user
    const coOwner = await this.userRepository.findByIdOrFail(command.coOwnerId);

    // They get an email each time, and removing them has no limit
    await this.rateLimiter.consume([invitationRateLimitRule(command.currentUser.id, this.rateLimitConfig)]);

    const updatedWishlist = wishlist.addCoOwner(coOwner);

    this.logger.info('Saving wishlist...', { wishlistId: updatedWishlist.id, updatedFields: ['coOwner'] });
    await this.wishlistRepository.save(updatedWishlist);

    await this.eventBus.publish(new UserAddedAsCoOwnerToWishlistEvent({ wishlist: updatedWishlist, coOwner }));
  }
}
