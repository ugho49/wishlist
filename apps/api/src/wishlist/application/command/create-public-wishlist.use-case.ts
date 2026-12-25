import type { ICurrentUser } from '@wishlist/common';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../domain/repository/wishlist.repository';
import type { WishlistOccasion } from '../../domain/wishlist-occasion.enum';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { Wishlist } from '../../domain/model/wishlist.model';
import { WishlistMode } from '../../domain/wishlist-mode.enum';

export type CreatePublicWishlistInput = {
  currentUser: ICurrentUser;
  title: string;
  description?: string;
  occasion: WishlistOccasion;
  occasionDate?: string;
  mode: WishlistMode;
};

/** A list without an event, open from the start to anyone holding its link. */
@Injectable()
export class CreatePublicWishlistUseCase {
  private readonly logger = getLogger(CreatePublicWishlistUseCase.name);

  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: CreatePublicWishlistInput): Promise<Wishlist> {
    this.logger.info('Create public wishlist request received', { command });
    const owner = await this.userRepository.findByIdOrFail(command.currentUser.id);

    const wishlist = Wishlist.create({
      id: this.wishlistRepository.newId(),
      title: command.title,
      description: command.description,
      ownerId: owner.id,
      eventIds: [],
      mode: command.mode,
      occasion: command.occasion,
      occasionDate: command.occasionDate,
    }).makePublic();

    await this.wishlistRepository.save(wishlist);

    return wishlist;
  }
}
