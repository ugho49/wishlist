import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { THEME_STORAGE_KEY } from '../theme/theme-preference';
import { LS_KEYS } from './services/auth.service';

const FRONT_DIR = join(import.meta.dirname, '../..');

type HeaderRule = { source?: string; regex?: string; headers: { key: string; value: string }[] };

/** The headers of `firebase.json` are only seen in production: what would break it silently is checked here. */
const { hosting } = JSON.parse(readFileSync(join(FRONT_DIR, '../../firebase.json'), 'utf8')) as {
  hosting: { trailingSlash: boolean; rewrites: { source: string; destination: string }[]; headers: HeaderRule[] };
};

describe('Content-Security-Policy of the hosting', () => {
  const policy = hosting.headers
    .find(rule => rule.source === '**')
    ?.headers.find(header => header.key === 'Content-Security-Policy')?.value;
  const directive = (name: string) => policy?.split('; ').find(part => part.startsWith(`${name} `));

  it('should allow the inline scripts of index.html, by their hash', () => {
    const html = readFileSync(join(FRONT_DIR, 'index.html'), 'utf8');
    const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1] ?? '');

    expect(inlineScripts).toHaveLength(1);
    for (const script of inlineScripts) {
      const hash = createHash('sha256').update(script).digest('base64');
      expect(directive('script-src')).toContain(`'sha256-${hash}'`);
    }
  });

  it('should read in these scripts what the app saves on the device', () => {
    const html = readFileSync(join(FRONT_DIR, 'index.html'), 'utf8');

    for (const key of [THEME_STORAGE_KEY, LS_KEYS.ACCESS_TOKEN]) {
      expect(html).toContain(`localStorage.getItem('${key}')`);
    }
  });

  it.each(['VITE_API_BASE_URL', 'VITE_POSTHOG_HOST'])('should allow the requests to %s of production', name => {
    const env = readFileSync(join(FRONT_DIR, '.env.production'), 'utf8');
    const url = new RegExp(`^${name}=(.+)$`, 'm').exec(env)?.[1];

    expect(url).toBeTruthy();
    expect(directive('connect-src')?.split(' ')).toContain(url);
  });

  it('should serve the fonts of the styles itself, and load none from another site', () => {
    const styles = readFileSync(join(FRONT_DIR, 'src/fonts.css'), 'utf8');
    const files = [...styles.matchAll(/url\("([^"]+)"\)/g)].map(match => match[1] ?? '');

    expect(directive('font-src')).toBe("font-src 'self'");
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(existsSync(join(FRONT_DIR, 'public', file)), file).toBe(true);
  });

  it('should run no other inline script, nor let another site embed the app', () => {
    expect(directive('script-src')).not.toContain('unsafe');
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'");
  });
});

describe('Cache of the hosting', () => {
  const cacheControl = (rule?: HeaderRule) => rule?.headers.find(header => header.key === 'Cache-Control')?.value;
  const pages = hosting.headers.find(rule => rule.regex);

  it('should keep the built files for a year: a change gives them another name', () => {
    expect(cacheControl(hosting.headers.find(rule => rule.source === '/assets/**'))).toBe(
      'public, max-age=31536000, immutable',
    );
  });

  it('should ask for the page again at each visit, since it names the built files', () => {
    expect(cacheControl(pages)).toBe('no-cache');

    const isPage = new RegExp(pages?.regex ?? '');
    for (const path of ['/', '/wishlists/01a2-b3', '/forgot-password/renew'])
      expect(isPage.test(path), path).toBe(true);
    for (const path of ['/assets/index-abc.js', '/sw.js']) expect(isPage.test(path), path).toBe(false);
  });

  it('should not answer the page in place of a missing file, which would be kept for a year', () => {
    expect(hosting.rewrites).toEqual([{ source: '!/@(assets|fonts)/**', destination: '/app.html' }]);
  });

  it('should answer the pages written by the build at the address that search engines know', () => {
    expect(hosting.trailingSlash).toBe(false);
  });
});
