import type {
  CreateItemInput,
  ImportItemsInput,
  MyReservedItemsFilters,
  ScanItemUrlInput,
  SetItemsPurchasedInput,
  UpdateItemInput,
} from '../../gql/generated-types';

import { INPUT_LIMITS } from '@wishlist/common';
import z from 'zod';

import { PictureUrlSchema, WebUrlSchema } from '../../core/common/web-url.schema';
import { PaginationFiltersSchema } from '../../core/graphql/common-type.schema';
import { ItemIdSchema, WishlistIdSchema } from '../../core/graphql/id.schema';
import { ReservedItemPeriod } from '../../gql/generated-types';

export const CreateItemInputSchema = z.object({
  wishlistId: WishlistIdSchema,
  name: z.string().nonempty().max(INPUT_LIMITS.itemName),
  description: z.string().max(INPUT_LIMITS.itemDescription).optional(),
  url: WebUrlSchema.optional(),
  score: z.number().int().min(0).max(5).optional(),
  pictureUrl: PictureUrlSchema.optional(),
}) satisfies z.ZodType<CreateItemInput>;

export const UpdateItemInputSchema = z.object({
  name: z.string().nonempty().max(INPUT_LIMITS.itemName),
  description: z.string().max(INPUT_LIMITS.itemDescription).optional(),
  url: WebUrlSchema.optional(),
  score: z.number().int().min(0).max(5).optional(),
  pictureUrl: PictureUrlSchema.optional(),
}) satisfies z.ZodType<UpdateItemInput>;

export const ScanItemUrlInputSchema = z.object({
  url: WebUrlSchema,
}) satisfies z.ZodType<ScanItemUrlInput>;

export const MyReservedItemsFiltersSchema = PaginationFiltersSchema.extend({
  period: z.enum(ReservedItemPeriod).default(ReservedItemPeriod.Reserved),
}) satisfies z.ZodType<MyReservedItemsFilters>;

export type ReservedItemsFilters = z.output<typeof MyReservedItemsFiltersSchema>;

export const MAX_IMPORTED_ITEMS_PER_CALL = 200;

export const ImportItemsInputSchema = z.object({
  wishlistId: WishlistIdSchema,
  sourceItemIds: z.array(ItemIdSchema).min(1).max(MAX_IMPORTED_ITEMS_PER_CALL),
}) satisfies z.ZodType<ImportItemsInput>;

export const ToggleItemReservedSchema = z.boolean().nullish();

export const MAX_PURCHASED_ITEMS_PER_CALL = 100;

export const SetItemsPurchasedInputSchema = z.object({
  itemIds: z.array(ItemIdSchema).min(1).max(MAX_PURCHASED_ITEMS_PER_CALL),
  purchased: z.boolean(),
}) satisfies z.ZodType<SetItemsPurchasedInput>;
