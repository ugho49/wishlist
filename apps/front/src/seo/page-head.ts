import type { IndexedPath } from './indexed-pages';

import { INDEXED_PAGES, pageUrl, SITE_URL } from './indexed-pages';

const SITE_NAME = 'Wishlist';
const DEFAULT_TITLE = 'Wishlist - Créez et partagez vos listes de souhaits';
const DEFAULT_DESCRIPTION =
  'Créez votre liste de cadeaux et partagez-la avec vos proches. Ils se répartissent les cadeaux sans doublon, et vous gardez la surprise.';
const OG_IMAGE = `${SITE_URL}/og-image.png`;

type MetaTag = { name: string; content: string } | { property: string; content: string };

export type PageHead = {
  title: string;
  /** The address to show in the results, whatever is added to the one that was opened. */
  canonical?: string;
  meta: MetaTag[];
};

/** What a page out of the search engines says of itself: the title of the tab, and the preview of a link sent to someone. */
export type PrivatePage = { title?: string; description?: string };

const socialTags = (title: string, description: string): MetaTag[] => [
  { property: 'og:type', content: 'website' },
  { property: 'og:site_name', content: SITE_NAME },
  { property: 'og:locale', content: 'fr_FR' },
  { property: 'og:title', content: title },
  { property: 'og:description', content: description },
  { property: 'og:image', content: OG_IMAGE },
  { property: 'og:image:width', content: '1200' },
  { property: 'og:image:height', content: '630' },
];

export const indexedPageHead = (path: IndexedPath): PageHead => {
  const { title: pageTitle, description } = INDEXED_PAGES[path];
  const title = `${pageTitle} | ${SITE_NAME}`;
  const url = pageUrl(path);

  return {
    title,
    canonical: url,
    meta: [
      { name: 'description', content: description },
      { name: 'robots', content: 'index, follow' },
      { property: 'og:url', content: url },
      ...socialTags(title, description),
    ],
  };
};

export const privatePageHead = ({
  title: pageTitle,
  description = DEFAULT_DESCRIPTION,
}: PrivatePage = {}): PageHead => {
  const title = pageTitle ? `${pageTitle} | ${SITE_NAME}` : DEFAULT_TITLE;

  return {
    title,
    meta: [
      { name: 'description', content: description },
      { name: 'robots', content: 'noindex, nofollow' },
      ...socialTags(title, description),
    ],
  };
};
