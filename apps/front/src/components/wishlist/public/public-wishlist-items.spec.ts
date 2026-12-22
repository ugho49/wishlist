import { describe, expect, it } from 'vitest';

import { shopName, sortPublicItems } from './public-wishlist-items';

describe('sortPublicItems', () => {
  it('should put my gifts first and the ones of the others last', () => {
    const others = { id: 'others', isReserved: true, isReservedByMe: false };
    const free = { id: 'free', isReserved: false, isReservedByMe: false };
    const mine = { id: 'mine', isReserved: true, isReservedByMe: true };

    expect(sortPublicItems([others, free, mine]).map(item => item.id)).toEqual(['mine', 'free', 'others']);
  });
});

describe('shopName', () => {
  it('should read the shop from the link', () => {
    expect(shopName('https://www.amazon.fr/dp/123')).toBe('amazon.fr');
  });

  it('should have none for a link that is not one', () => {
    expect(shopName('pas un lien')).toBeUndefined();
  });
});
