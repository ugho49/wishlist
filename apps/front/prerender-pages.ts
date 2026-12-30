import type { Plugin, ResolvedConfig } from 'vite';

import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const HEAD_SLOT = '<!-- page-head -->';
const CONTENT_SLOT = '<div id="root"></div>';

/** Fills an empty place of the HTML. Fails when it is gone, or else every page would be published without it. */
const fill = (html: string, slot: string, content: string) => {
  if (html.split(slot).length !== 2) throw new Error(`index.html must hold "${slot}" once`);
  return html.replace(slot, () => content);
};

/**
 * Writes one HTML file for each page of `INDEXED_PAGES`, with its content and its own title, and the sitemap. Google can
 * run the app to read a page, but later and with less care, and the other engines and the assistants don't run it.
 *
 * Every other address answers `app.html`, the empty app, which search engines are told not to show (see `firebase.json`).
 */
export const prerenderPages = (): Plugin => {
  let config: ResolvedConfig;

  return {
    name: 'prerender-pages',
    // Not for the build of the pages, made below with the same configuration
    apply: (_config, { isSsrBuild }) => !isSsrBuild,
    configResolved(resolved) {
      config = resolved;
    },

    async closeBundle(error) {
      if (config.command !== 'build' || error) return;

      const outDir = resolve(config.root, config.build.outDir);
      // In the project, for the build to find its packages
      const pagesDir = join(config.cacheDir, 'pages');

      await build({
        configFile: config.configFile,
        mode: config.mode,
        logLevel: 'warn',
        build: {
          ssr: 'src/prerender.tsx',
          outDir: pagesDir,
          emptyOutDir: true,
          copyPublicDir: false,
          reportCompressedSize: false,
          rolldownOptions: { output: { entryFileNames: 'prerender.mjs' } },
        },
        ssr: { noExternal: true },
      });
      const { writePages, appHead, sitemap } = (await import(
        `${pathToFileURL(join(pagesDir, 'prerender.mjs')).href}?${Date.now()}`
      )) as typeof import('./src/prerender.tsx');
      const pages = await writePages();

      const template = await readFile(join(outDir, 'index.html'), 'utf8');
      const write = async (file: string, content: string) => {
        await mkdir(dirname(join(outDir, file)), { recursive: true });
        await writeFile(join(outDir, file), content);
      };

      await write('app.html', fill(template, HEAD_SLOT, appHead()));
      for (const { path, head, content } of pages) {
        const html = fill(template, HEAD_SLOT, head);
        await write(join(path, 'index.html'), fill(html, CONTENT_SLOT, `<div id="root">${content}</div>`));
      }
      await write('sitemap.xml', sitemap());
      await rm(pagesDir, { recursive: true });

      config.logger.info(`Pages written for the search engines: ${pages.map(page => page.path).join(' ')}`);
    },

    /** `vite preview` answers the same files as the hosting, for the end-to-end tests. */
    configurePreviewServer(server) {
      const outDir = resolve(config.root, config.build.outDir);

      server.middlewares.use((request, _response, next) => {
        const { pathname } = new URL(request.url ?? '/', 'http://localhost');
        const isPage = request.headers.accept?.includes('text/html') && !extname(pathname);
        const page = join(pathname, 'index.html');
        if (isPage) request.url = existsSync(join(outDir, page)) ? page : '/app.html';
        next();
      });
    },
  };
};
