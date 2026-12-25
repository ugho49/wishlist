import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';
import type { WishlistMode } from '../../domain/wishlist-mode.enum';

import { type ICurrentUser, type UserId, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';

export type UpdateWishlistManagementInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  management: {
    ownerId: UserId;
    coOwnerId?: UserId;
    mode: WishlistMode;
  };
};

const invalidManagement = (message: string) => new BusinessRuleException('INVALID_WISHLIST_MANAGEMENT', message);

/**
 * Admin only: hands a list to another owner and/or co-owner, or switches its mode. The three are set together since
 * they constrain each other. Silent on purpose: no mail, unlike a co-owner added by the owner.
 */
@Injectable()
export class UpdateWishlistManagementUseCase {
  private readonly logger = getLogger(UpdateWishlistManagementUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly userRepository: UserRepository,
    private readonly eventRepository: EventRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: UpdateWishlistManagementInput): Promise<void> {
    this.logger.info('Update wishlist management request received', { command });
    await this.transactionManager.runInTransaction(async tx => {
      const wishlist = await this.wishlistRepository.lockByIdOrFail(command.wishlistId, tx);

      if (!wishlist.canChangeManagementBy(command.currentUser)) {
        throw new ForbiddenException('Only an admin can change the managers or the mode of a list');
      }

      const updatedWishlist = wishlist.changeManagement(command.management);
      const { ownerId, coOwnerId } = updatedWishlist;

      if (coOwnerId && !updatedWishlist.canHaveCoOwner()) {
        throw invalidManagement('A list in surprise mode cannot have a co-owner');
      }

      if (coOwnerId && updatedWishlist.isOwner(coOwnerId)) {
        throw invalidManagement('The owner cannot be the co-owner');
      }

      const events = await this.eventRepository.findByIds(updatedWishlist.eventIds, tx);
      if (events.some(event => !event.accepts(updatedWishlist))) {
        throw new BusinessRuleException(
          'SURPRISE_LIST_REQUIRED',
          'The lists of a standalone secret santa stay in surprise mode',
        );
      }

      await this.userRepository.findByIdOrFail(ownerId, tx);
      if (coOwnerId) {
        await this.userRepository.findByIdOrFail(coOwnerId, tx);
      }

      this.logger.info('Saving wishlist...', {
        wishlistId: updatedWishlist.id,
        updatedFields: ['ownerId', 'coOwnerId', 'mode'],
      });
      await this.wishlistRepository.save(updatedWishlist, tx);
    });
  }
}
