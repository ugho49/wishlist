import type { IndexedPath } from './seo/indexed-pages';
import type { PageHead } from './seo/page-head';

import './prerender-visitor';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { renderToString } from 'react-dom/server';
import { Provider as ReduxProvider } from 'react-redux';

import { BUILD_HEAD_ATTRIBUTE } from './components/SEO';
import { createQueryClient } from './core/query-client';
import { store } from './core/store';
import { router as appRouter } from './router';
import { INDEXED_PAGES, INDEXED_PATHS, pageUrl } from './seo/indexed-pages';
import { indexedPageHead, privatePageHead } from './seo/page-head';
import { AppThemeProvider } from './theme/ThemeProvider';

/** Only used by the build (see `prerender-pages.ts`): nothing here is sent to the browser. */

const ESCAPED: Record<string, string> = { '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' };
const escapeHtml = (text: string) => text.replace(/[&"<>]/g, character => ESCAPED[character] ?? character);

/** The tags leave once the app writes its own (see `SEO`). */
const tagToHtml = (tag: string, attributes: Record<string, string>) =>
  `<${tag} ${BUILD_HEAD_ATTRIBUTE} ${Object.entries(attributes)
    .map(([name, value]) => `${name}="${escapeHtml(value)}"`)
    .join(' ')} />`;

const headToHtml = ({ title, canonical, meta }: PageHead): string =>
  [
    `<title ${BUILD_HEAD_ATTRIBUTE}>${escapeHtml(title)}</title>`,
    ...(canonical ? [tagToHtml('link', { rel: 'canonical', href: canonical })] : []),
    ...meta.map(tag => tagToHtml('meta', tag)),
  ].join('\n    ');

const contentToHtml = async (path: IndexedPath): Promise<string> => {
  const router = createRouter({ ...appRouter.options, history: createMemoryHistory({ initialEntries: [path] }) });
  await router.load();

  const html = renderToString(
    <QueryClientProvider client={createQueryClient()}>
      <ReduxProvider store={store}>
        <AppThemeProvider>
          <RouterProvider router={router} />
        </AppThemeProvider>
      </ReduxProvider>
    </QueryClientProvider>,
  );
  // An error or a page still loading renders something else, without a word
  if (!html.includes('</h1>') || !html.includes('</main>')) throw new Error(`The page ${path} could not be written`);

  return html;
};

/** The title and description of a page, and what it shows when it is written in advance. */
export type WrittenPage = { path: string; head: string; content: string };

export const writePages = (): Promise<WrittenPage[]> =>
  Promise.all(
    INDEXED_PATHS.map(async path => ({
      path,
      head: headToHtml(indexedPageHead(path)),
      content: INDEXED_PAGES[path].prerendered ? await contentToHtml(path) : '',
    })),
  );

/** The head of the empty app, for every other address. */
export const appHead = (): string => headToHtml(privatePageHead());

export const sitemap = (): string =>
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${INDEXED_PATHS.map(path => `  <url><loc>${pageUrl(path)}</loc></url>`).join('\n')}
</urlset>
`;
