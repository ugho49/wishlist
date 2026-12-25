import { INPUT_LIMITS } from '@wishlist/common';
import { z } from 'zod';

import { DraftService } from '../../../core/services/draft.service';
import { WishlistMode, WishlistOccasion } from '../../../gql';
import { zodRequiredString, zodText } from '../../../utils/validation';
import { OCCASIONS } from './wishlist-occasion';

export const publicWishlistFormSchema = z.object({
  occasion: z.enum(WishlistOccasion),
  title: zodRequiredString(INPUT_LIMITS.title),
  occasionDate: z.string(),
  description: zodText(INPUT_LIMITS.description),
  surprise: z.boolean(),
});

export type PublicWishlistForm = z.infer<typeof publicWishlistFormSchema>;

export const emptyPublicWishlistForm = (occasion = WishlistOccasion.Wedding): PublicWishlistForm => ({
  occasion,
  title: '',
  occasionDate: '',
  description: '',
  surprise: OCCASIONS[occasion].surprise,
});

export const toCreatePublicWishlistInput = (form: PublicWishlistForm) => ({
  occasion: form.occasion,
  title: form.title,
  occasionDate: form.occasionDate || undefined,
  description: form.description || undefined,
  mode: form.surprise ? WishlistMode.Surprise : WishlistMode.Shared,
});

/** Being typed: nothing is mandatory yet. */
const draftSchema = z.object({
  occasion: z.enum(WishlistOccasion),
  title: z.string(),
  occasionDate: z.string(),
  description: z.string(),
  surprise: z.boolean(),
});

export const publicWishlistDrafts = new DraftService<PublicWishlistForm>('public-wishlist', draftSchema);
