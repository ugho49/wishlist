import { INPUT_LIMITS } from '@wishlist/common';

import { PictureUrlSchema, WebUrlSchema } from './web-url.schema';
import { describe, expect, it } from 'bun:test';

const NOT_WEB_URLS = [
  'javascript:alert(1)',
  'data:image/svg+xml,<svg/>',
  'file:///etc/passwd',
  'ftp://files.test/a.png',
  'nothing',
];

describe('WebUrlSchema', () => {
  it.each(['https://shop.test/a', 'http://shop.test/a'])('should accept %s', url => {
    expect(WebUrlSchema.parse(url)).toBe(url);
  });

  it.each(NOT_WEB_URLS)('should refuse %s', url => {
    expect(WebUrlSchema.safeParse(url).success).toBe(false);
  });
});

describe('PictureUrlSchema', () => {
  it('should keep an https address', () => {
    expect(PictureUrlSchema.parse('https://cdn.test/a.png?w=1')).toBe('https://cdn.test/a.png?w=1');
  });

  it('should upgrade an http address', () => {
    expect(PictureUrlSchema.parse('http://cdn.test/a.png')).toBe('https://cdn.test/a.png');
  });

  it('should refuse an address too long once upgraded', () => {
    const prefix = 'http://cdn.test/';
    const url = prefix + 'a'.repeat(INPUT_LIMITS.url - prefix.length);

    expect(url).toHaveLength(INPUT_LIMITS.url);
    expect(PictureUrlSchema.safeParse(url).success).toBe(false);
  });

  it.each(NOT_WEB_URLS)('should refuse %s', url => {
    expect(PictureUrlSchema.safeParse(url).success).toBe(false);
  });
});
