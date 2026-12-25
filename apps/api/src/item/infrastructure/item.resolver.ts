import type { ICurrentUser, WishlistId } from '@wishlist/common';

import { createPagedResponse, type ItemId } from '@wishlist/common';
import { Args, Mutation, Query, Resolver } from '@znight/graphql';
import { match } from 'ts-pattern';

import { Authenticated } from '../../auth/infrastructure/decorators/public.metadata';
import { RateLimit } from '../../auth/infrastructure/decorators/rate-limit.decorator';
import { CurrentUser } from '../../auth/infrastructure/decorators/user.decorator';
import { DEFAULT_RESULT_NUMBER } from '../../core/common/pagination';
import {
  type CreateItemInput,
  type CreateItemResult,
  type DeleteItemResult,
  type GetImportableItemsOutput,
  type GetMyReservedItemsResult,
  ReservedItemPeriod as GqlReservedItemPeriod,
  type ImportItemsInput,
  type ImportItemsResult,
  type MyReservedItemsFilters,
  type ScanItemUrlInput,
  type ScanItemUrlResult,
  type SetItemsPurchasedInput,
  type SetItemsPurchasedResult,
  type ToggleItemResult,
  type UpdateItemInput,
  type UpdateItemResult,
} from '../../gql/generated-types';
import { CreateItemUseCase } from '../application/command/create-item.use-case';
import { DeleteItemUseCase } from '../application/command/delete-item.use-case';
import { ImportItemsUseCase } from '../application/command/import-items.use-case';
import { SetItemsPurchasedUseCase } from '../application/command/set-items-purchased.use-case';
import { ToggleItemUseCase } from '../application/command/toggle-item.use-case';
import { UpdateItemUseCase } from '../application/command/update-item.use-case';
import { GetAnonymousReserversUseCase } from '../application/query/get-anonymous-reservers.use-case';
import { GetImportableItemsUseCase } from '../application/query/get-importable-items.use-case';
import { GetMyReservedItemsUseCase } from '../application/query/get-my-reserved-items.use-case';
import { ScanItemUrlUseCase } from '../application/query/scan-item-url.use-case';
import { type ReservedItemPeriod } from '../domain/wishlist-item.repository';
import { itemMapper } from './item.mapper';
import {
  CreateItemInputSchema,
  ImportItemsInputSchema,
  ItemIdSchema,
  MyReservedItemsFiltersSchema,
  ScanItemUrlInputSchema,
  SetItemsPurchasedInputSchema,
  ToggleItemReservedSchema,
  UpdateItemInputSchema,
  WishlistIdSchema,
} from './item.schema';

const toReservedItemPeriod = (period: GqlReservedItemPeriod): ReservedItemPeriod =>
  match(period)
    .with(GqlReservedItemPeriod.All, () => 'all' as const)
    .with(GqlReservedItemPeriod.Reserved, () => 'reserved' as const)
    .with(GqlReservedItemPeriod.Past, () => 'past' as const)
    .exhaustive();

@Resolver()
@Authenticated()
export class ItemResolver {
  constructor(
    private readonly createItemUseCase: CreateItemUseCase,
    private readonly updateItemUseCase: UpdateItemUseCase,
    private readonly deleteItemUseCase: DeleteItemUseCase,
    private readonly toggleItemUseCase: ToggleItemUseCase,
    private readonly scanItemUrlUseCase: ScanItemUrlUseCase,
    private readonly getImportableItemsUseCase: GetImportableItemsUseCase,
    private readonly getMyReservedItemsUseCase: GetMyReservedItemsUseCase,
    private readonly importItemsUseCase: ImportItemsUseCase,
    private readonly setItemsPurchasedUseCase: SetItemsPurchasedUseCase,
    private readonly getAnonymousReserversUseCase: GetAnonymousReserversUseCase,
  ) {}

  @Query()
  async importableItems(
    @Args('wishlistId', WishlistIdSchema) wishlistId: WishlistId,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<GetImportableItemsOutput> {
    const items = await this.getImportableItemsUseCase.execute({ userId: currentUser.id, wishlistId });

    return {
      __typename: 'GetImportableItemsOutput',
      items: items.map(item => itemMapper.toGqlItem({ item, displayUserAndSuggested: false })),
    };
  }

  @Query()
  async myReservedItems(
    @Args('filters', MyReservedItemsFiltersSchema) filters: MyReservedItemsFilters,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<GetMyReservedItemsResult> {
    const pageSize = filters.limit ?? DEFAULT_RESULT_NUMBER;
    const pageNumber = filters.page ?? 1;

    const { items, totalCount, purchasedCount } = await this.getMyReservedItemsUseCase.execute({
      userId: currentUser.id,
      period: toReservedItemPeriod(filters.period ?? GqlReservedItemPeriod.Reserved),
      pageNumber,
      pageSize,
    });
    const { anonymousReservers } = await this.getAnonymousReserversUseCase.execute({
      currentUser,
      wishlistIds: [...new Set(items.map(item => item.wishlistId))],
    });

    const pagedResponse = createPagedResponse({
      resources: items.map(item => itemMapper.toGqlReservedItem(item, anonymousReservers.get(item.wishlistId))),
      options: { pageSize, totalElements: totalCount, pageNumber },
    });

    return {
      __typename: 'GetReservedItemsPagedResponse',
      data: pagedResponse.resources,
      pagination: {
        __typename: 'Pagination',
        totalPages: pagedResponse.pagination.total_pages,
        totalElements: pagedResponse.pagination.total_elements,
        pageNumber: pagedResponse.pagination.page_number,
        pageSize: pagedResponse.pagination.pages_size,
      },
      purchasedCount,
    };
  }

  @Mutation()
  async setItemsPurchased(
    @Args('input', SetItemsPurchasedInputSchema) input: SetItemsPurchasedInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<SetItemsPurchasedResult> {
    const { items } = await this.setItemsPurchasedUseCase.execute({
      currentUser,
      itemIds: input.itemIds,
      purchased: input.purchased,
    });

    return {
      __typename: 'SetItemsPurchasedOutput',
      items: items.map(item => ({
        __typename: 'ItemPurchaseState',
        itemId: item.itemId,
        purchasedAt: item.purchasedAt?.toISOString(),
      })),
    };
  }

  @Mutation()
  async importItems(
    @Args('input', ImportItemsInputSchema) input: ImportItemsInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<ImportItemsResult> {
    const items = await this.importItemsUseCase.execute({
      currentUser,
      wishlistId: input.wishlistId,
      sourceItemIds: input.sourceItemIds,
    });

    return {
      __typename: 'ImportItemsOutput',
      items: items.map(item => itemMapper.toGqlItem({ item, displayUserAndSuggested: false })),
    };
  }

  @Mutation()
  async createItem(
    @Args('input', CreateItemInputSchema) input: CreateItemInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<CreateItemResult> {
    const item = await this.createItemUseCase.execute({
      currentUser,
      wishlistId: input.wishlistId,
      newItem: {
        name: input.name,
        description: input.description ?? undefined,
        score: input.score ?? undefined,
        url: input.url ?? undefined,
        pictureUrl: input.pictureUrl ?? undefined,
      },
    });

    return itemMapper.toGqlItem({ item, displayUserAndSuggested: true });
  }

  @Mutation()
  async updateItem(
    @Args('itemId', ItemIdSchema) itemId: ItemId,
    @Args('input', UpdateItemInputSchema) input: UpdateItemInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<UpdateItemResult> {
    await this.updateItemUseCase.execute({
      itemId,
      currentUser,
      updateItem: {
        name: input.name,
        description: input.description ?? undefined,
        score: input.score ?? undefined,
        url: input.url ?? undefined,
        pictureUrl: input.pictureUrl ?? undefined,
      },
    });

    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async deleteItem(
    @Args('itemId', ItemIdSchema) itemId: ItemId,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<DeleteItemResult> {
    await this.deleteItemUseCase.execute({ itemId, currentUser });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async toggleItem(
    @Args('itemId', ItemIdSchema) itemId: ItemId,
    @Args('reserved', ToggleItemReservedSchema) reserved: boolean | null | undefined,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<ToggleItemResult> {
    const { wishlistId, takers } = await this.toggleItemUseCase.execute({
      itemId,
      reserved: reserved ?? undefined,
      currentUser,
    });
    const { anonymousReservers } = await this.getAnonymousReserversUseCase.execute({
      currentUser,
      wishlistIds: [wishlistId],
    });

    return {
      __typename: 'ToggleItemOutput',
      takers: takers.map(taker => itemMapper.toGqlItemTaker(taker, anonymousReservers.get(wishlistId))),
    };
  }

  @Mutation()
  @RateLimit('scanItemUrl')
  async scanItemUrl(@Args('input', ScanItemUrlInputSchema) input: ScanItemUrlInput): Promise<ScanItemUrlResult> {
    const { pictureUrl } = await this.scanItemUrlUseCase.execute({ url: input.url });

    return {
      __typename: 'ScanItemUrlOutput',
      pictureUrl,
    };
  }
}
