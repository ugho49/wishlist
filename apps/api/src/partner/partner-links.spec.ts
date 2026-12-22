import { PartnerConfig } from './partner.config';
import { PartnerLinks } from './partner-links';
import { describe, expect, it } from 'bun:test';

const partnerLinks = (config: Partial<PartnerConfig> = {}) =>
  new PartnerLinks(
    Object.assign(new PartnerConfig(), {
      amazonTags: 'amazon.fr=wishlist-21, www.amazon.de=wishlistde-21',
      ...config,
    }),
  );

describe('PartnerLinks', () => {
  describe('toPartnerUrl', () => {
    it.each([
      ['https://www.amazon.fr/dp/B01', 'https://www.amazon.fr/dp/B01?tag=wishlist-21'],
      ['https://amazon.fr/dp/B01?th=1', 'https://amazon.fr/dp/B01?th=1&tag=wishlist-21'],
      ['https://www.amazon.de/dp/B01', 'https://www.amazon.de/dp/B01?tag=wishlistde-21'],
      ['https://www.amazon.fr/dp/B01?tag=someone-21', 'https://www.amazon.fr/dp/B01?tag=wishlist-21'],
    ])('should tag the Amazon link %s', (url, expected) => {
      expect(partnerLinks().toPartnerUrl(url)).toBe(expected);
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
      expect(partnerLinks().toPartnerUrl(url)).toBeUndefined();
    });
  });

  it('should be off when nothing is configured', () => {
    const links = new PartnerLinks(new PartnerConfig());

    expect(links.isActive).toBe(false);
    expect(links.tipUrl).toBeUndefined();
    expect(links.toPartnerUrl('https://www.amazon.fr/dp/B01')).toBeUndefined();
  });

  it('should treat blank variables as not configured', () => {
    const links = partnerLinks({ amazonTags: ' ', tipUrl: '' });

    expect(links.isActive).toBe(false);
    expect(links.tipUrl).toBeUndefined();
  });

  it('should be active when a tag is configured', () => {
    expect(partnerLinks().isActive).toBe(true);
  });

  it.each([
    ['a tag without its domain', { amazonTags: 'wishlist-21' }],
    ['an empty id', { amazonTags: 'amazon.fr=' }],
    ['a tip link that is not a web page', { tipUrl: 'javascript:alert(1)' }],
  ])('should refuse to start with %s', (_, config) => {
    expect(() => partnerLinks(config)).toThrow();
  });
});
