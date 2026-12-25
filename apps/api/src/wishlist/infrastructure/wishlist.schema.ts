import { INPUT_LIMITS } from '@wishlist/common';
import { match } from 'ts-pattern';
import z from 'zod';

import { PaginationFiltersSchema } from '../../core/graphql/common-type.schema';
import { UserIdSchema } from '../../core/graphql/id.schema';
import {
  type AddWishlistCoOwnerInput,
  type AdminWishlistPaginationFilters,
  WishlistMode as GqlWishlistMode,
  WishlistOccasion as GqlWishlistOccasion,
} from '../../gql/generated-types';
import { WishlistMode } from '../domain/wishlist-mode.enum';
import { WishlistOccasion } from '../domain/wishlist-occasion.enum';

export const WishlistModeSchema = z.enum(GqlWishlistMode).transform(mode =>
  match(mode)
    .with(GqlWishlistMode.Surprise, () => WishlistMode.SURPRISE)
    .with(GqlWishlistMode.Shared, () => WishlistMode.SHARED)
    .exhaustive(),
);

export const WishlistOccasionSchema = z.enum(GqlWishlistOccasion).transform(occasion =>
  match(occasion)
    .with(GqlWishlistOccasion.Wedding, () => WishlistOccasion.WEDDING)
    .with(GqlWishlistOccasion.Birth, () => WishlistOccasion.BIRTH)
    .with(GqlWishlistOccasion.Birthday, () => WishlistOccasion.BIRTHDAY)
    .with(GqlWishlistOccasion.Housewarming, () => WishlistOccasion.HOUSEWARMING)
    .with(GqlWishlistOccasion.Other, () => WishlistOccasion.OTHER)
    .exhaustive(),
);

const OccasionDateSchema = z.iso.date({ message: 'occasionDate must be in format YYYY-MM-DD' });

export const CreatePublicWishlistInputSchema = z.object({
  title: z.string().trim().nonempty().max(INPUT_LIMITS.title),
  description: z.string().max(INPUT_LIMITS.description).optional(),
  occasion: WishlistOccasionSchema,
  occasionDate: OccasionDateSchema.optional(),
  mode: WishlistModeSchema,
});

export type CreatePublicWishlistParsedInput = z.output<typeof CreatePublicWishlistInputSchema>;

/** The secret of the public link, as found in the address: anything else than a known token is simply not found. */
export const PublicTokenSchema = z.string().max(40);

export const UpdateWishlistInputSchema = z.object({
  title: z
    .string()
    .nonempty()
    .max(INPUT_LIMITS.title)
    .nullish()
    .transform(title => title ?? undefined),
  description: z.string().max(INPUT_LIMITS.description).nullish(),
  occasion: WishlistOccasionSchema.nullish(),
  occasionDate: OccasionDateSchema.nullish(),
});

export type UpdateWishlistParsedInput = z.output<typeof UpdateWishlistInputSchema>;

export const AddWishlistCoOwnerInputSchema = z.object({
  userId: UserIdSchema,
}) satisfies z.ZodType<AddWishlistCoOwnerInput>;

export const AdminWishlistPaginationFiltersSchema = PaginationFiltersSchema.extend({
  userId: UserIdSchema,
}) satisfies z.ZodType<AdminWishlistPaginationFilters>;

export type AdminWishlistFilters = z.output<typeof AdminWishlistPaginationFiltersSchema>;

/** The rules between the fields (no co-owner in surprise mode, owner ≠ co-owner) are business rules of the use case. */
export const AdminUpdateWishlistManagementInputSchema = z.object({
  ownerId: UserIdSchema,
  coOwnerId: UserIdSchema.nullish(),
  mode: WishlistModeSchema,
});

export type AdminUpdateWishlistManagementParsedInput = z.output<typeof AdminUpdateWishlistManagementInputSchema>;
