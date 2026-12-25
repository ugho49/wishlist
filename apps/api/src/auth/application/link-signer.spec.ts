import { AuthConfig } from './auth.config';
import { LinkSigner } from './link-signer';
import { describe, expect, it } from 'bun:test';

const signerWith = (accessTokenSecret: string) =>
  new LinkSigner(Object.assign(new AuthConfig(), { accessTokenSecret }));

describe('LinkSigner', () => {
  const signer = signerWith('a-secret');
  const token = signer.sign('guest', 'attendee-1');

  it('should give back the id it signed', () => {
    expect(token).toMatch(/^attendee-1\.[\w-]{43}$/);
    expect(signer.verify('guest', token)).toBe('attendee-1');
  });

  it.each([
    ['another id', token.replace('attendee-1', 'attendee-2')],
    ['a cut signature', token.slice(0, -4)],
    ['no signature', 'attendee-1'],
    ['nothing', ''],
  ])('should refuse a token with %s', (_, forged) => {
    expect(signer.verify('guest', forged)).toBeUndefined();
  });

  it('should refuse a token made for something else, or with another secret', () => {
    expect(signer.verify('notification:new_items', token)).toBeUndefined();
    expect(signerWith('another-secret').verify('guest', token)).toBeUndefined();
  });
});
