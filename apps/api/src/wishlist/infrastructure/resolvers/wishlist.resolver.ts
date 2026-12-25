import { type UserId, type WishlistId } from '@wishlist/common';
import { Args, Loader, Query, Resolver } from '@znight/graphql';
import { NotFoundException } from '@znight/http';

import { Authenticated } from '../../../auth/infrastructure/decorators/public.metadata';
import { CurrentUserId } from '../../../auth/infrastructure/decorators/user.decorator';
import { type PageFilters, PaginationFiltersSchema } from '../../../core/graphql/common-type.schema';
import { isId } from '../../../core/graphql/id.schema';
import { toGqlPagination } from '../../../core/graphql/pagination';
import { type GetMyWishlistsResult, type GetWishlistByIdResult, type Wishlist } from '../../../gql/generated-types';
import { GetWishlistsByUserUseCase } from '../../application/query/get-wishlists-by-user.use-case';
import { WishlistsById } from '../wishlist.dataloader';
import { wishlistMapper } from '../wishlist.mapper';

@Resolver()
@Authenticated()
export class WishlistResolver {
  constructor(private readonly getWishlistsByUserUseCase: GetWishlistsByUserUseCase) {}

  @Query()
  async wishlist(
    @Args('id') id: WishlistId,
    @Loader() wishlistsLoader: Loader<WishlistsById>,
  ): Promise<GetWishlistByIdResult> {
    const wishlist = isId(id) ? await wishlistsLoader.load(id) : undefined;
    if (!wishlist) {
      throw new NotFoundException('Wishlist not found');
    }
    return wishlist as Wishlist;
  }

  @Query()
  async wishlists(
    @Args('filters', PaginationFiltersSchema) filters: PageFilters,
    @CurrentUserId() currentUserId: UserId,
  ): Promise<GetMyWishlistsResult> {
    const { wishlists, totalCount } = await this.getWishlistsByUserUseCase.execute({
      userId: currentUserId,
      pageNumber: filters.page,
      pageSize: filters.limit,
    });

    return {
      __typename: 'GetWishlistsPagedResponse',
      data: wishlists.map(wishlist => wishlistMapper.toGqlWishlist({ wishlist })),
      pagination: toGqlPagination(filters, totalCount),
    };
  }
}
