import { b64urlDecode, b64urlEncode, encryptPayload, generateVapidKeys, vapidAuthorization } from './web-push';
import { describe, expect, it } from 'bun:test';

describe('web push', () => {
  describe('encryptPayload', () => {
    it('should encrypt exactly like the RFC 8291 example', async () => {
      const body = await encryptPayload(
        {
          p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
          auth: 'BTBZMqHH6r4Tts7J_aSIgg',
        },
        new TextEncoder().encode('When I grow up, I want to be a watermelon'),
        {
          ephemeral: {
            publicKey: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
            privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
          },
          salt: 'DGv6ra1nlYgDCS1FRnbzlw',
        },
      );

      expect(b64urlEncode(body)).toBe(
        'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
      );
    });

    it('should use a fresh salt and ephemeral key for every message', async () => {
      const subscription = {
        p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
        auth: 'BTBZMqHH6r4Tts7J_aSIgg',
      };
      const plaintext = new TextEncoder().encode('hello');

      const first = await encryptPayload(subscription, plaintext);
      const second = await encryptPayload(subscription, plaintext);

      // salt (16) + record size (4) + key id length (1) + ephemeral key (65) + ciphertext (5 + 1) + tag (16)
      expect(first).toHaveLength(108);
      expect(b64urlEncode(first)).not.toBe(b64urlEncode(second));
    });
  });

  describe('vapidAuthorization', () => {
    it("should sign a token for the push service's origin, verifiable with the public key", async () => {
      const keys = await generateVapidKeys();
      expect(b64urlDecode(keys.publicKey)).toHaveLength(65);
      expect(b64urlDecode(keys.privateKey)).toHaveLength(32);

      const now = Date.UTC(2026, 11, 16, 17);
      const header = await vapidAuthorization(
        'https://web.push.apple.com/QGx3abc',
        keys,
        'mailto:contact@example.com',
        now,
      );

      const [, jwt, k] = header.match(/^vapid t=([^,]+), k=(.+)$/) ?? [];
      expect(k).toBe(keys.publicKey);

      const [encodedHeader = '', encodedClaims = '', signature = ''] = (jwt ?? '').split('.');
      expect(JSON.parse(new TextDecoder().decode(b64urlDecode(encodedClaims)))).toEqual({
        aud: 'https://web.push.apple.com',
        exp: now / 1000 + 12 * 3600,
        sub: 'mailto:contact@example.com',
      });

      const publicKey = await crypto.subtle.importKey(
        'raw',
        b64urlDecode(keys.publicKey),
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['verify'],
      );
      const valid = await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        publicKey,
        b64urlDecode(signature),
        new TextEncoder().encode(`${encodedHeader}.${encodedClaims}`),
      );
      expect(valid).toBe(true);
    });
  });
});
