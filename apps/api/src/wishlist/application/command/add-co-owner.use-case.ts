import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { type ICurrentUser, type UserId, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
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
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
  ) {}

  async execute(command: AddCoOwnerInput): Promise<void> {
    this.logger.info('Add co-owner request received', { command });
    const added = await this.transactionManager.runInTransaction(async tx => {
      const wishlist = await this.wishlistRepository.lockByIdOrFail(command.wishlistId, tx);

      // Only the owner can add a co-owner
      if (!wishlist.isOwner(command.currentUser.id)) {
        throw new ForbiddenException('Only the owner can add a co-owner');
      }

      // A list in surprise mode is for its owner only
      if (!wishlist.canHaveCoOwner()) {
        throw new BusinessRuleException(
          'INVALID_WISHLIST_MANAGEMENT',
          'Cannot add a co-owner to a list in surprise mode',
        );
      }

      // Cannot add the owner as co-owner
      if (wishlist.isOwner(command.coOwnerId)) {
        throw new BusinessRuleException('INVALID_WISHLIST_MANAGEMENT', 'Cannot add the owner as co-owner');
      }

      const owner = await this.userRepository.findByIdOrFail(command.currentUser.id, tx);
      owner.assertCanEmailOthers();

      // Fetch the co-owner user
      const coOwner = await this.userRepository.findByIdOrFail(command.coOwnerId, tx);

      // They get an email each time, and removing them has no limit
      await this.rateLimiter.consume([invitationRateLimitRule(command.currentUser.id, this.rateLimitConfig)]);

      const updatedWishlist = wishlist.addCoOwner(coOwner);

      this.logger.info('Saving wishlist...', { wishlistId: updatedWishlist.id, updatedFields: ['coOwner'] });
      await this.wishlistRepository.save(updatedWishlist, tx);

      return new UserAddedAsCoOwnerToWishlistEvent({ wishlist: updatedWishlist, coOwner });
    });

    await this.eventBus.publish(added);
  }
}
