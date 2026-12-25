import type { ICurrentUser } from '@wishlist/common';

import { type WishlistId } from '@wishlist/common';
import { Args, Loader, Mutation, Query, Resolver } from '@znight/graphql';
import { NotFoundException } from '@znight/http';

import { IsAdmin } from '../../../auth/infrastructure/decorators/admin.decorator';
import { CurrentUser } from '../../../auth/infrastructure/decorators/user.decorator';
import { WishlistIdSchema } from '../../../core/graphql/id.schema';
import { toGqlPagination } from '../../../core/graphql/pagination';
import {
  type AdminDeleteWishlistResult,
  type AdminGetWishlistByIdResult,
  type AdminGetWishlistsResult,
  type AdminRemoveWishlistCoOwnerResult,
  type AdminRemoveWishlistLogoResult,
  type AdminUpdateWishlistManagementResult,
  type AdminUpdateWishlistResult,
} from '../../../gql/generated-types';
import { DeleteWishlistUseCase } from '../../application/command/delete-wishlist.use-case';
import { RemoveCoOwnerUseCase } from '../../application/command/remove-co-owner.use-case';
import { RemoveWishlistLogoUseCase } from '../../application/command/remove-wishlist-logo.use-case';
import { UpdateWishlistUseCase } from '../../application/command/update-wishlist.use-case';
import { UpdateWishlistManagementUseCase } from '../../application/command/update-wishlist-management.use-case';
import { GetWishlistsByUserUseCase } from '../../application/query/get-wishlists-by-user.use-case';
import { WishlistsById } from '../wishlist.dataloader';
import { wishlistMapper } from '../wishlist.mapper';
import {
  AdminUpdateWishlistManagementInputSchema,
  type AdminUpdateWishlistManagementParsedInput,
  type AdminWishlistFilters,
  AdminWishlistPaginationFiltersSchema,
  UpdateWishlistInputSchema,
  type UpdateWishlistParsedInput,
} from '../wishlist.schema';

@IsAdmin()
@Resolver()
export class WishlistAdminResolver {
  constructor(
    private readonly getWishlistsByUserUseCase: GetWishlistsByUserUseCase,
    private readonly updateWishlistUseCase: UpdateWishlistUseCase,
    private readonly deleteWishlistUseCase: DeleteWishlistUseCase,
    private readonly removeWishlistLogoUseCase: RemoveWishlistLogoUseCase,
    private readonly removeCoOwnerUseCase: RemoveCoOwnerUseCase,
    private readonly updateWishlistManagementUseCase: UpdateWishlistManagementUseCase,
  ) {}

  @Query()
  async adminWishlist(
    @Args('id', WishlistIdSchema) id: WishlistId,
    @Loader() wishlistsLoader: Loader<WishlistsById>,
  ): Promise<AdminGetWishlistByIdResult> {
    // The dataloader resolves any wishlist for an admin.
    const wishlist = await wishlistsLoader.load(id);
    if (!wishlist) {
      throw new NotFoundException(`Wishlist with id ${id} not found`);
    }
    return wishlistMapper.toAdminView(wishlist);
  }

  @Query()
  async adminWishlists(
    @Args('filters', AdminWishlistPaginationFiltersSchema) filters: AdminWishlistFilters,
  ): Promise<AdminGetWishlistsResult> {
    const { wishlists, totalCount } = await this.getWishlistsByUserUseCase.execute({
      userId: filters.userId,
      pageNumber: filters.page,
      pageSize: filters.limit,
    });

    return {
      __typename: 'AdminGetWishlists',
      data: wishlists.map(wishlist => wishlistMapper.toAdminView(wishlistMapper.toGqlWishlist({ wishlist }))),
      pagination: toGqlPagination(filters, totalCount),
    };
  }

  @Mutation()
  async adminUpdateWishlist(
    @Args('id', WishlistIdSchema) wishlistId: WishlistId,
    @Args('input', UpdateWishlistInputSchema) input: UpdateWishlistParsedInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<AdminUpdateWishlistResult> {
    await this.updateWishlistUseCase.execute({
      wishlistId,
      currentUser,
      updateWishlist: input,
    });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async adminDeleteWishlist(
    @Args('id', WishlistIdSchema) wishlistId: WishlistId,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<AdminDeleteWishlistResult> {
    await this.deleteWishlistUseCase.execute({ wishlistId, currentUser });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async adminRemoveWishlistLogo(
    @Args('id', WishlistIdSchema) wishlistId: WishlistId,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<AdminRemoveWishlistLogoResult> {
    await this.removeWishlistLogoUseCase.execute({ wishlistId, currentUser });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async adminRemoveWishlistCoOwner(
    @Args('id', WishlistIdSchema) wishlistId: WishlistId,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<AdminRemoveWishlistCoOwnerResult> {
    await this.removeCoOwnerUseCase.execute({ wishlistId, currentUser });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async adminUpdateWishlistManagement(
    @Args('id', WishlistIdSchema) wishlistId: WishlistId,
    @Args('input', AdminUpdateWishlistManagementInputSchema) input: AdminUpdateWishlistManagementParsedInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<AdminUpdateWishlistManagementResult> {
    await this.updateWishlistManagementUseCase.execute({
      wishlistId,
      currentUser,
      management: { ownerId: input.ownerId, coOwnerId: input.coOwnerId ?? undefined, mode: input.mode },
    });
    return { __typename: 'VoidOutput', success: true };
  }
}
