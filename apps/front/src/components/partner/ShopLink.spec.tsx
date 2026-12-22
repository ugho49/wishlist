import { act, cleanup, render, screen } from '@testing-library/react';

import { setPartnerLinksEnabled } from './partner-preference';
import { ShopLink } from './ShopLink';

const url = 'https://www.amazon.fr/dp/B01';
const partnerUrl = `${url}?tag=wishlist-21`;
const link = () => screen.queryByRole('link');

describe('ShopLink', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('should open the partner link and say it is sponsored', () => {
    render(<ShopLink item={{ url, partnerUrl }}>Voir</ShopLink>);

    expect(link()?.getAttribute('href')).toBe(partnerUrl);
    expect(link()?.getAttribute('rel')).toBe('noopener sponsored');
  });

  it('should open the original link when the shop has no program', () => {
    render(<ShopLink item={{ url, partnerUrl: null }}>Voir</ShopLink>);

    expect(link()?.getAttribute('href')).toBe(url);
    expect(link()?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('should follow the choice of the visitor right away', () => {
    render(<ShopLink item={{ url, partnerUrl }}>Voir</ShopLink>);

    act(() => setPartnerLinksEnabled(false));
    expect(link()?.getAttribute('href')).toBe(url);

    act(() => setPartnerLinksEnabled(true));
    expect(link()?.getAttribute('href')).toBe(partnerUrl);
  });

  it('should render nothing for a wish without a link', () => {
    render(<ShopLink item={{ url: null }}>Voir</ShopLink>);

    expect(link()).toBeNull();
  });
});
