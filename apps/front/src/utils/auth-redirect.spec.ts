import { describe, expect, it } from 'vitest';

import { safeRedirectUrl } from './auth-redirect';

describe('safeRedirectUrl', () => {
  it('keeps a path of the app with its query', () => {
    expect(safeRedirectUrl('/secret-santas/new?resume=true')).toBe('/secret-santas/new?resume=true');
  });

  it.each([undefined, '', 'https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)'])(
    'sends %s to the home page',
    redirectUrl => {
      expect(safeRedirectUrl(redirectUrl)).toBe('/');
    },
  );
});
