import { describe, expect, it } from 'vitest';

import { WishlistMode, WishlistOccasion } from '../../../gql';
import {
  emptyPublicWishlistForm,
  publicWishlistFormSchema,
  toCreatePublicWishlistInput,
} from './public-wishlist-draft';

describe('public wishlist form', () => {
  it('should keep the surprise for a birthday, not for a wedding', () => {
    expect(emptyPublicWishlistForm(WishlistOccasion.Birthday).surprise).toBe(true);
    expect(emptyPublicWishlistForm(WishlistOccasion.Wedding).surprise).toBe(false);
  });

  it('should need a title only', () => {
    const form = emptyPublicWishlistForm();

    expect(publicWishlistFormSchema.safeParse(form).success).toBe(false);
    expect(publicWishlistFormSchema.safeParse({ ...form, title: 'Léa & Tom' }).success).toBe(true);
  });

  it('should leave out what is not filled', () => {
    expect(toCreatePublicWishlistInput({ ...emptyPublicWishlistForm(), title: 'Léa & Tom' })).toEqual({
      occasion: WishlistOccasion.Wedding,
      title: 'Léa & Tom',
      occasionDate: undefined,
      description: undefined,
      mode: WishlistMode.Shared,
    });
  });
});
