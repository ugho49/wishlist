import type { PageHead } from './page-head';

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { INDEXED_PAGES, INDEXED_PATHS, pageUrl } from './indexed-pages';
import { indexedPageHead, privatePageHead } from './page-head';

const ROUTES_DIR = join(import.meta.dirname, '../routes');

const metaOf = ({ meta }: PageHead, key: string) =>
  meta.filter(tag => ('name' in tag ? tag.name : tag.property) === key).map(tag => tag.content);

describe('indexedPageHead', () => {
  it('should let search engines show the page, at its own address', () => {
    const head = indexedPageHead('/liste-de-noel');

    expect(head.canonical).toBe('https://wishlistapp.fr/liste-de-noel');
    expect(metaOf(head, 'robots')).toEqual(['index, follow']);
    expect(metaOf(head, 'description')).toEqual([INDEXED_PAGES['/liste-de-noel'].description]);
    expect(head.title).toBe(`${INDEXED_PAGES['/liste-de-noel'].title} | Wishlist`);
  });

  it('should give each page its own title and its own description, short enough for the results', () => {
    const pages = Object.values(INDEXED_PAGES);

    expect(new Set(pages.map(page => page.title)).size).toBe(pages.length);
    expect(new Set(pages.map(page => page.description)).size).toBe(pages.length);
    for (const { title, description } of pages) {
      expect(title.length, title).toBeLessThanOrEqual(55);
      expect(description.length, description).toBeLessThanOrEqual(170);
    }
  });

  it.each(INDEXED_PATHS)('should match the route that shows %s', path => {
    const name = path === '/' ? 'index' : path.slice(1);
    const file = [`${name}.tsx`, `_anonymous-with-layout/${name}.tsx`]
      .map(candidate => join(ROUTES_DIR, candidate))
      .find(candidate => existsSync(candidate));

    expect(file).toBeDefined();
    expect(readFileSync(file ?? '', 'utf8')).toContain(`<SEO page="${path}" />`);
    expect(pageUrl(path)).toBe(`https://wishlistapp.fr${path}`);
  });
});

describe('privatePageHead', () => {
  it('should keep the page out of the search engines', () => {
    const head = privatePageHead({ title: 'Les envies de Léa' });

    expect(head.title).toBe('Les envies de Léa | Wishlist');
    expect(metaOf(head, 'robots')).toEqual(['noindex, nofollow']);
    expect(head.canonical).toBeUndefined();
  });

  it('should still fill the preview of a link sent to someone', () => {
    const head = privatePageHead();

    expect(metaOf(head, 'og:title')).toEqual([head.title]);
    expect(metaOf(head, 'og:description')).not.toEqual(['']);
    expect(metaOf(head, 'og:image')).toEqual(['https://wishlistapp.fr/og-image.png']);
  });
});
