import { cleanup, render, screen } from '@testing-library/react';

import { environment } from '../../environment';
import { PartnerNotice } from './PartnerNotice';
import { ShopLink } from './ShopLink';

const AMAZON_URL = 'https://www.amazon.fr/dp/B01';
const SENTENCE_OF_AMAZON =
  'En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises.';

const renderLink = (url: string) => {
  render(<ShopLink url={url}>Voir</ShopLink>);
  const link = screen.getByRole('link');
  return { href: link.getAttribute('href'), rel: link.getAttribute('rel') };
};

vi.mock('../../environment', () => ({ environment: {} }));

describe('ShopLink and PartnerNotice', () => {
  afterEach(cleanup);

  describe('with a partner tag', () => {
    beforeEach(() => {
      environment.amazonPartnerTag = 'wishlist-21';
    });

    it.each([
      ['https://www.amazon.fr/dp/B01', 'https://www.amazon.fr/dp/B01?tag=wishlist-21'],
      ['https://amazon.fr/dp/B01?th=1', 'https://amazon.fr/dp/B01?th=1&tag=wishlist-21'],
      ['https://www.amazon.fr/dp/B01?tag=someone-21', 'https://www.amazon.fr/dp/B01?tag=wishlist-21'],
    ])('should tag %s, and let Amazon see where the visit comes from', (url, expected) => {
      expect(renderLink(url)).toEqual({ href: expected, rel: 'noopener sponsored' });
    });

    it.each([
      ['another shop', 'https://www.example.com/p/1'],
      ['the Amazon of another country', 'https://www.amazon.de/dp/B01'],
      ['a short link', 'https://amzn.eu/d/abc'],
      ['a lookalike', 'https://notamazon.fr/dp/B01'],
      ['a lookalike subdomain', 'https://amazon.fr.example.com/dp/B01'],
      ['what is not a link', 'amazon.fr'],
    ])('should leave %s as it is', (_, url) => {
      expect(renderLink(url)).toEqual({ href: url, rel: 'noopener noreferrer' });
    });

    it('should show the sentence of Amazon under the wishes with a partner link', () => {
      const { container } = render(<PartnerNotice items={[{ url: null }, { url: AMAZON_URL }]} />);

      expect(container.textContent).toContain(SENTENCE_OF_AMAZON);
    });

    it('should say nothing when no wish has a partner link', () => {
      const { container } = render(<PartnerNotice items={[{ url: null }, { url: 'https://www.example.com' }]} />);

      expect(container.textContent).toBe('');
    });
  });

  describe('without a partner tag', () => {
    beforeEach(() => {
      environment.amazonPartnerTag = '';
    });

    it('should leave the links to Amazon as they are, and say nothing', () => {
      expect(renderLink(AMAZON_URL)).toEqual({ href: AMAZON_URL, rel: 'noopener noreferrer' });

      const { container } = render(<PartnerNotice items={[{ url: AMAZON_URL }]} />);
      expect(container.textContent).toBe('');
    });
  });
});
