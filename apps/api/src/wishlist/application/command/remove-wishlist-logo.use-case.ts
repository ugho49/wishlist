import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BucketService } from '../../../core/bucket/bucket.service';
import { TransactionManager } from '../../../core/database/transaction-manager';

export type RemoveWishlistLogoInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
};

@Injectable()
export class RemoveWishlistLogoUseCase {
  private readonly logger = getLogger(RemoveWishlistLogoUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly bucketService: BucketService,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: RemoveWishlistLogoInput): Promise<void> {
    this.logger.info('Remove wishlist logo request received', { command });
    const wishlist = await this.wishlistRepository.findByIdOrFail(command.wishlistId);

    if (!wishlist.canBeModifiedBy(command.currentUser)) {
      throw new ForbiddenException('You cannot modify this wishlist');
    }

    const destination = this.bucketService.getLogoDestination(command.wishlistId);
    this.logger.info('Removing logo from bucket...', { wishlistId: command.wishlistId, destination });
    await this.bucketService.removeIfExist({ destination });

    this.logger.info('Saving wishlist...', { wishlistId: wishlist.id, updatedFields: ['logoUrl'] });
    await this.transactionManager.runInTransaction(async tx => {
      const current = await this.wishlistRepository.lockByIdOrFail(wishlist.id, tx);
      await this.wishlistRepository.save(current.updateLogoUrl(undefined), tx);
    });
  }
}
