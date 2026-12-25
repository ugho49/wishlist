import type { ICurrentUser, ItemId, UserId, WishlistId } from '@wishlist/common';

import { Args, Mutation, Query, Resolver } from '@znight/graphql';

import { Authenticated, Public } from '../../../auth/infrastructure/decorators/public.metadata';
import { CurrentUser, OptionalCurrentUserId } from '../../../auth/infrastructure/decorators/user.decorator';
import { FlagSchema } from '../../../core/graphql/common-type.schema';
import {
  type CreatePublicWishlistResult,
  type GetPublicWishlistResult,
  type RenewPublicWishlistLinkResult,
  type SetPublicItemReservationResult,
  type SetWishlistPublicResult,
} from '../../../gql/generated-types';
import { ItemIdSchema } from '../../../item/infrastructure/item.schema';
import { CreatePublicWishlistUseCase } from '../../application/command/create-public-wishlist.use-case';
import { RenewPublicWishlistLinkUseCase } from '../../application/command/renew-public-wishlist-link.use-case';
import { SetPublicItemReservationUseCase } from '../../application/command/set-public-item-reservation.use-case';
import { SetWishlistPublicUseCase } from '../../application/command/set-wishlist-public.use-case';
import { GetPublicWishlistUseCase } from '../../application/query/get-public-wishlist.use-case';
import { wishlistMapper } from '../wishlist.mapper';
import {
  CreatePublicWishlistInputSchema,
  type CreatePublicWishlistParsedInput,
  PublicTokenSchema,
  WishlistIdSchema,
} from '../wishlist.schema';

/** The lists open to anyone holding their link, with or without an event. */
@Resolver()
@Authenticated()
export class PublicWishlistResolver {
  constructor(
    private readonly getPublicWishlistUseCase: GetPublicWishlistUseCase,
    private readonly createPublicWishlistUseCase: CreatePublicWishlistUseCase,
    private readonly setWishlistPublicUseCase: SetWishlistPublicUseCase,
    private readonly renewPublicWishlistLinkUseCase: RenewPublicWishlistLinkUseCase,
    private readonly setPublicItemReservationUseCase: SetPublicItemReservationUseCase,
  ) {}

  @Query()
  @Public()
  async publicWishlist(
    @Args('token', PublicTokenSchema) token: string,
    @OptionalCurrentUserId() viewerId: UserId | undefined,
  ): Promise<GetPublicWishlistResult> {
    const wishlist = await this.getPublicWishlistUseCase.execute({ token, viewerId });

    return {
      __typename: 'PublicWishlist',
      ...wishlist,
      occasion: wishlist.occasion && wishlistMapper.toGqlOccasion(wishlist.occasion),
      mode: wishlistMapper.toGqlWishlistMode(wishlist.mode),
      items: wishlist.items.map(item => ({ __typename: 'PublicWishlistItem', ...item })),
    };
  }

  @Mutation()
  async createPublicWishlist(
    @Args('input', CreatePublicWishlistInputSchema) input: CreatePublicWishlistParsedInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<CreatePublicWishlistResult> {
    const wishlist = await this.createPublicWishlistUseCase.execute({ currentUser, ...input });
    return wishlistMapper.toGqlWishlist({ wishlist });
  }

  @Mutation()
  async setWishlistPublic(
    @Args('id', WishlistIdSchema) wishlistId: WishlistId,
    @Args('isPublic', FlagSchema) isPublic: boolean,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<SetWishlistPublicResult> {
    const wishlist = await this.setWishlistPublicUseCase.execute({ currentUser, wishlistId, isPublic });
    return wishlistMapper.toGqlWishlist({ wishlist });
  }

  @Mutation()
  async renewPublicWishlistLink(
    @Args('id', WishlistIdSchema) wishlistId: WishlistId,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<RenewPublicWishlistLinkResult> {
    const wishlist = await this.renewPublicWishlistLinkUseCase.execute({ currentUser, wishlistId });
    return wishlistMapper.toGqlWishlist({ wishlist });
  }

  @Mutation()
  async setPublicItemReservation(
    @Args('token', PublicTokenSchema) token: string,
    @Args('itemId', ItemIdSchema) itemId: ItemId,
    @Args('reserved', FlagSchema) reserved: boolean,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<SetPublicItemReservationResult> {
    const item = await this.setPublicItemReservationUseCase.execute({ currentUser, token, itemId, reserved });
    return { __typename: 'PublicWishlistItem', ...item };
  }
}
