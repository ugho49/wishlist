import { type EventId, type UserId, type WishlistId } from '@wishlist/common';
import { match } from 'ts-pattern';
import z from 'zod';

import {
  type AddWishlistCoOwnerInput,
  type AdminWishlistPaginationFilters,
  WishlistMode as GqlWishlistMode,
  type UpdateWishlistInput,
} from '../../gql/generated-types';
import { WishlistMode } from '../domain/wishlist-mode.enum';

export const WishlistIdSchema = z.string().transform(val => val as WishlistId);
export const EventIdSchema = z.string().transform(val => val as EventId);
export const UserIdSchema = z.string().transform(val => val as UserId);

export const UpdateWishlistInputSchema = z.object({
  title: z.string().nonempty().max(100),
  description: z.string().max(2000).optional(),
}) satisfies z.ZodType<UpdateWishlistInput>;

export const AddWishlistCoOwnerInputSchema = z.object({
  userId: UserIdSchema,
}) satisfies z.ZodType<AddWishlistCoOwnerInput>;

export const AdminWishlistPaginationFiltersSchema = z.object({
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).optional(),
  userId: UserIdSchema,
}) satisfies z.ZodType<AdminWishlistPaginationFilters>;

export const WishlistModeSchema = z.enum(GqlWishlistMode).transform(mode =>
  match(mode)
    .with(GqlWishlistMode.Surprise, () => WishlistMode.SURPRISE)
    .with(GqlWishlistMode.Shared, () => WishlistMode.SHARED)
    .exhaustive(),
);

/** The rules between the fields (no co-owner in surprise mode, owner ≠ co-owner) are business rules of the use case. */
export const AdminUpdateWishlistManagementInputSchema = z.object({
  ownerId: z.uuid().transform(val => val as UserId),
  coOwnerId: z
    .uuid()
    .transform(val => val as UserId)
    .nullish(),
  mode: WishlistModeSchema,
});

export type AdminUpdateWishlistManagementParsedInput = z.output<typeof AdminUpdateWishlistManagementInputSchema>;
