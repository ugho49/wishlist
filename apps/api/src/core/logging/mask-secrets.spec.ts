import { MASKED, maskSecrets } from './mask-secrets';
import { describe, expect, it } from 'bun:test';

describe('maskSecrets', () => {
  it.each([
    'password',
    'oldPassword',
    'newPassword',
    'passwordHash',
    'token',
    'accessToken',
    'refreshToken',
    'publicToken',
    'shareToken',
    'revealToken',
    'clientSecret',
    'apiKey',
    'verificationCode',
    'authorization',
    'endpoint',
    'p256dh',
    'PASSWORD',
  ])('should mask the field %s', field => {
    expect(maskSecrets({ [field]: 'value' })).toEqual({ [field]: MASKED });
  });

  it('should mask at any level, and keep the rest', () => {
    expect(maskSecrets({ userId: 'u1', users: [{ name: 'Léa', revealToken: 'abc' }], count: 2, at: null })).toEqual({
      userId: 'u1',
      users: [{ name: 'Léa', revealToken: MASKED }],
      count: 2,
      at: null,
    });
  });

  it.each([
    ['https://app.fr/forgot-password/renew?email=lea%40test.fr&token=abc', `token=${MASKED}`],
    ['https://app.fr/secret-santas/draw/abc', `/secret-santas/draw/${MASKED}`],
    ['https://app.fr/secret-santas/join/abc?join=true', `/secret-santas/join/${MASKED}?join=true`],
    ['https://app.fr/lists/abc', `/lists/${MASKED}`],
    ['Voir <a href="https://app.fr/lists/abc">la liste</a>', `/lists/${MASKED}">la liste</a>`],
  ])('should mask the secret of the link %s', (text, expected) => {
    const masked = maskSecrets({ url: text }) as { url: string };

    expect(masked.url).toContain(expected);
    expect(masked.url).not.toContain('abc');
  });

  it('should keep the links without secret', () => {
    const url = 'https://app.fr/secret-santas/0199b0c2?tab=participants';

    expect(maskSecrets({ url })).toEqual({ url });
  });

  it('should leave errors and dates to their serializer, and never write a file', () => {
    const error = new Error('boom');
    const date = new Date();

    expect(maskSecrets({ error, date, file: new File(['x'], 'x.png'), data: Buffer.from('x') })).toEqual({
      error,
      date,
      file: '[binary]',
      data: '[binary]',
    });
  });

  it('should stop on an object that contains itself', () => {
    const loop: Record<string, unknown> = { name: 'loop' };
    loop['self'] = loop;

    expect(() => maskSecrets(loop)).not.toThrow();
  });
});
