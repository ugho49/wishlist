import type { Plugin } from 'vite';

import { gzipSync } from 'node:zlib';

const toKb = (bytes: number) => Math.round(bytes / 1024);

/**
 * Fails the build when the JavaScript that every visitor downloads before the first screen gets too heavy.
 * The usual cause is silent: a route file, or a module of the first load, imports something from the file of a page,
 * and the whole page comes with it.
 */
export const initialLoadBudget = ({ maxGzipKb }: { maxGzipKb: number }): Plugin => ({
  name: 'initial-load-budget',
  // Not for the builds of the end-to-end tests: with another NODE_ENV, React comes in its development version.
  // Nor for the pages written by the build (`prerender-pages.ts`): no visitor downloads that code
  apply: (_config, { command, isSsrBuild }) =>
    command === 'build' && !isSsrBuild && process.env['NODE_ENV'] === 'production',
  generateBundle(_options, bundle) {
    const files = new Set(
      Object.values(bundle)
        .filter(file => file.type === 'chunk' && file.isEntry)
        .map(file => file.fileName),
    );
    // A set also visits what is added to it on the way
    for (const fileName of files) {
      const file = bundle[fileName];
      if (file?.type === 'chunk') for (const imported of file.imports) files.add(imported);
    }

    const chunks = [...files].flatMap(fileName => {
      const file = bundle[fileName];
      return file?.type === 'chunk' ? [file] : [];
    });
    const gzipKb = toKb(chunks.reduce((total, chunk) => total + gzipSync(chunk.code).length, 0));
    if (gzipKb <= maxGzipKb) {
      this.info(`First load: ${gzipKb} KB of JavaScript once compressed (limit: ${maxGzipKb} KB)`);
      return;
    }

    const heaviest = chunks
      .flatMap(chunk => Object.entries(chunk.modules))
      .sort(([, a], [, b]) => b.renderedLength - a.renderedLength)
      .slice(0, 15)
      .map(
        ([id, { renderedLength }]) =>
          `  ${toKb(renderedLength)} KB  ${id.replace(/^.*\/(?=node_modules|apps|libs)/, '')}`,
      );

    this.error(
      [
        `The first load weighs ${gzipKb} KB of JavaScript once compressed, over the limit of ${maxGzipKb} KB.`,
        'Its heaviest modules, before compression:',
        ...heaviest,
        'Load what a single page needs with that page, or raise the limit in vite.config.ts if it is worth it.',
      ].join('\n'),
    );
  },
});
