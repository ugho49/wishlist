import type { WishlistRepository } from '../../domain/repository/wishlist.repository';

import { type ICurrentUser, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BucketService } from '../../../core/bucket/bucket.service';
import { TransactionManager } from '../../../core/database/transaction-manager';

export type UploadWishlistLogoInput = {
  currentUser: ICurrentUser;
  wishlistId: WishlistId;
  file: File;
};

export type UploadWishlistLogoResult = {
  logoUrl: string;
};

@Injectable()
export class UploadWishlistLogoUseCase {
  private readonly logger = getLogger(UploadWishlistLogoUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly bucketService: BucketService,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(command: UploadWishlistLogoInput): Promise<UploadWishlistLogoResult> {
    this.logger.info('Upload wishlist logo request received', { command });
    const wishlist = await this.wishlistRepository.findByIdOrFail(command.wishlistId);

    if (!wishlist.isOwnerOrCoOwner(command.currentUser.id)) {
      throw new ForbiddenException('You cannot modify this wishlist');
    }

    const destination = this.bucketService.getLogoDestination(command.wishlistId);

    try {
      this.logger.info('Removing existing logo from bucket...', { wishlistId: command.wishlistId, destination });
      await this.bucketService.removeIfExist({ destination });
    } catch (e) {
      this.logger.error('Fail to delete existing logo for wishlist', { wishlistId: wishlist.id, error: e });
    }

    this.logger.info('Uploading new logo to bucket...', { wishlistId: command.wishlistId, destination });
    const newLogoUrl = await this.bucketService.uploadFile({
      destination,
      file: command.file,
    });

    this.logger.info('Saving wishlist...', { wishlistId: wishlist.id, updatedFields: ['logoUrl'] });
    await this.transactionManager.runInTransaction(async tx => {
      // The list may have changed during the upload
      const current = await this.wishlistRepository.lockByIdOrFail(wishlist.id, tx);
      await this.wishlistRepository.save(current.updateLogoUrl(newLogoUrl), tx);
    });

    return { logoUrl: newLogoUrl };
  }
}
