import { canEditWishlist } from './wishlist-permissions';

describe('canEditWishlist', () => {
  const wishlist = { owner: { id: 'owner' }, coOwner: { id: 'co-owner' } };

  it.each([
    ['owner', true],
    ['co-owner', true],
    ['relative', false],
    [undefined, false],
  ])('for %s: %s', (userId, expected) => {
    expect(canEditWishlist(wishlist, userId)).toBe(expected);
  });

  it('is never true without a list or a co-owner', () => {
    expect(canEditWishlist(undefined, 'owner')).toBe(false);
    expect(canEditWishlist({ owner: { id: 'owner' } }, undefined)).toBe(false);
  });
});
