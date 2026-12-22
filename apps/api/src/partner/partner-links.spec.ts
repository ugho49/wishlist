import { PartnerConfig } from './partner.config';
import { PartnerLinks } from './partner-links';
import { describe, expect, it } from 'bun:test';

const partnerLinks = (config: Partial<PartnerConfig> = {}) =>
  new PartnerLinks(
    Object.assign(new PartnerConfig(), {
      amazonTags: 'amazon.fr=wishlist-21, www.amazon.de=wishlistde-21',
      awinPublisherId: '999',
      awinShops: 'shop.com=1234',
      ...config,
    }),
  );

describe('PartnerLinks', () => {
  describe('toPartnerLink', () => {
    it.each([
      ['https://www.amazon.fr/dp/B01', 'https://www.amazon.fr/dp/B01?tag=wishlist-21'],
      ['https://amazon.fr/dp/B01?th=1', 'https://amazon.fr/dp/B01?th=1&tag=wishlist-21'],
      ['https://www.amazon.de/dp/B01', 'https://www.amazon.de/dp/B01?tag=wishlistde-21'],
      ['https://www.amazon.fr/dp/B01?tag=someone-21', 'https://www.amazon.fr/dp/B01?tag=wishlist-21'],
    ])('should tag the Amazon link %s', (url, expected) => {
      expect(partnerLinks().toPartnerLink(url)).toEqual({ url: expected, needsConsent: false });
    });

    it('should go through Awin for a shop of the network, only with consent, keeping the destination', () => {
      const url = 'https://www.shop.com/a123?color=red&size=m';
      const link = partnerLinks().toPartnerLink(url);
      const partnerUrl = new URL(link?.url ?? '');

      expect(link?.needsConsent).toBe(true);
      expect(partnerUrl.origin + partnerUrl.pathname).toBe('https://www.awin1.com/cread.php');
      expect(Object.fromEntries(partnerUrl.searchParams)).toEqual({
        awinmid: '1234',
        awinaffid: '999',
        cons: '1',
        ued: url,
      });
    });

    it.each([
      ['a shop without a program', 'https://www.example.com/p/1'],
      ['a marketplace without a tag', 'https://www.amazon.es/dp/B01'],
      ['a lookalike domain', 'https://notamazon.fr/dp/B01'],
      ['a domain used as a subdomain', 'https://amazon.fr.evil.com/dp/B01'],
      ['a link that is not a web page', 'javascript:alert(1)//amazon.fr'],
      ['an invalid link', 'amazon'],
      ['no link', undefined],
      ['a null link', null],
    ])('should return nothing for %s', (_, url) => {
      expect(partnerLinks().toPartnerLink(url)).toBeUndefined();
    });
  });

  it('should be off when nothing is configured', () => {
    const links = new PartnerLinks(new PartnerConfig());

    expect(links.hasAmazon).toBe(false);
    expect(links.networkShops).toEqual([]);
    expect(links.tipUrl).toBeUndefined();
    expect(links.toPartnerLink('https://www.amazon.fr/dp/B01')).toBeUndefined();
  });

  it('should treat blank variables as not configured', () => {
    const links = partnerLinks({ amazonTags: ' ', awinPublisherId: '', awinShops: '', tipUrl: '' });

    expect(links.hasAmazon).toBe(false);
    expect(links.networkShops).toEqual([]);
    expect(links.tipUrl).toBeUndefined();
  });

  it('should list the configured programs', () => {
    expect(partnerLinks().hasAmazon).toBe(true);
    expect(partnerLinks().networkShops).toEqual(['shop.com']);
  });

  it.each([
    ['a tag without its domain', { amazonTags: 'wishlist-21' }],
    ['an empty id', { amazonTags: 'amazon.fr=' }],
    ['Awin shops without a publisher', { awinPublisherId: undefined }],
    ['a tip link that is not a web page', { tipUrl: 'javascript:alert(1)' }],
  ])('should refuse to start with %s', (_, config) => {
    expect(() => partnerLinks(config)).toThrow();
  });
});
