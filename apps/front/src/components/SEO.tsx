import type { IndexedPath } from '../seo/indexed-pages';
import type { PrivatePage } from '../seo/page-head';

import { useLayoutEffect } from 'react';
import { Helmet } from 'react-helmet-async';

import { indexedPageHead, privatePageHead } from '../seo/page-head';

/** On the tags that the build writes in the HTML files (see `prerender-pages.ts`). */
export const BUILD_HEAD_ATTRIBUTE = 'data-build-head';

type SEOProps = ({ page: IndexedPath } & { [Key in keyof PrivatePage]?: never }) | (PrivatePage & { page?: never });

/**
 * Title and description of the page. Search engines only show the pages of `INDEXED_PAGES`, given by their path; any other
 * page tells them not to.
 */
export const SEO = ({ page, ...privatePage }: SEOProps) => {
  // Two descriptions or two canonical addresses in a page: search engines keep the first one, which is not its own
  useLayoutEffect(() => {
    for (const tag of document.querySelectorAll(`[${BUILD_HEAD_ATTRIBUTE}]`)) tag.remove();
  }, []);

  // The build writes the head by itself
  if (import.meta.env.SSR) return null;

  const { title, canonical, meta } = page ? indexedPageHead(page) : privatePageHead(privatePage);

  return (
    <Helmet>
      <title>{title}</title>
      {canonical ? <link rel="canonical" href={canonical} /> : null}
      {meta.map(tag => (
        <meta key={'name' in tag ? tag.name : tag.property} {...tag} />
      ))}
    </Helmet>
  );
};
