import { act, cleanup, render, screen } from '@testing-library/react';

import { readPartnerPreference, setPartnerCookieAccepted, setPartnerLinksEnabled } from './partner-preference';
import { ShopLink } from './ShopLink';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const amazon = {
  url: 'https://www.amazon.fr/dp/B01',
  partnerLink: { url: 'https://www.amazon.fr/dp/B01?tag=wishlist-21', needsConsent: false },
};
const networkShop = {
  url: 'https://www.shop.com/a1',
  partnerLink: { url: 'https://www.awin1.com/cread.php?ued=shop', needsConsent: true },
};
const link = () => screen.queryByRole('link');

describe('ShopLink', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('should open the partner link and say it is sponsored', () => {
    render(<ShopLink item={amazon}>Voir</ShopLink>);

    expect(link()?.getAttribute('href')).toBe(amazon.partnerLink.url);
    expect(link()?.getAttribute('rel')).toBe('noopener sponsored');
  });

  it('should open the original link when the shop has no program', () => {
    render(<ShopLink item={{ url: amazon.url, partnerLink: null }}>Voir</ShopLink>);

    expect(link()?.getAttribute('href')).toBe(amazon.url);
    expect(link()?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('should follow the choice of the visitor right away', () => {
    render(<ShopLink item={amazon}>Voir</ShopLink>);

    act(() => setPartnerLinksEnabled(false));
    expect(link()?.getAttribute('href')).toBe(amazon.url);

    act(() => setPartnerLinksEnabled(true));
    expect(link()?.getAttribute('href')).toBe(amazon.partnerLink.url);
  });

  it('should go through the shop network only once its cookie is accepted', () => {
    render(<ShopLink item={networkShop}>Voir</ShopLink>);
    expect(link()?.getAttribute('href')).toBe(networkShop.url);

    act(() => setPartnerCookieAccepted(false));
    expect(link()?.getAttribute('href')).toBe(networkShop.url);

    act(() => setPartnerCookieAccepted(true));
    expect(link()?.getAttribute('href')).toBe(networkShop.partnerLink.url);

    act(() => setPartnerLinksEnabled(false));
    expect(link()?.getAttribute('href')).toBe(networkShop.url);
  });

  it('should render nothing for a wish without a link', () => {
    render(<ShopLink item={{ url: null }}>Voir</ShopLink>);

    expect(link()).toBeNull();
  });
});

describe('readPartnerPreference', () => {
  beforeEach(() => localStorage.clear());

  it('should forget the answer about the cookie after six months', () => {
    const now = Date.UTC(2026, 11, 22);
    setPartnerCookieAccepted(true, now);

    expect(readPartnerPreference(now + 181 * DAY_IN_MS).cookieAccepted).toBe(true);
    expect(readPartnerPreference(now + 183 * DAY_IN_MS).cookieAccepted).toBeUndefined();
  });

  it('should use the defaults when the stored value is broken', () => {
    localStorage.setItem('wl_partner_links', '{');

    expect(readPartnerPreference()).toEqual({ enabled: true, cookieAccepted: undefined });
  });
});
