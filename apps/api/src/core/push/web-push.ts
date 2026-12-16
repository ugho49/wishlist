/**
 * Web Push (RFC 8030) without dependency, in WebCrypto: VAPID authentication (RFC 8292) and
 * aes128gcm message encryption (RFC 8291). Browsers (Safari for an installed web app on iPhone,
 * Chrome, Firefox) only deliver messages encrypted for their subscription.
 */
import type { PushSubscriptionKeys } from './push.type';

export type VapidKeys = {
  /** Uncompressed P-256 public key (65 bytes) in base64url. */
  publicKey: string;
  /** P-256 private scalar (32 bytes) in base64url. */
  privateKey: string;
};

const encoder = new TextEncoder();

export function b64urlEncode(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64url');
}

export function b64urlDecode(input: string): Uint8Array<ArrayBuffer> {
  const decoded = Buffer.from(input.replace(/\s/g, ''), 'base64url');
  const out = new Uint8Array(decoded.length);
  out.set(decoded);
  return out;
}

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** JWK of a P-256 key from its uncompressed form (0x04 ‖ x ‖ y) and, when given, its private scalar. */
function p256Jwk(publicKey: Uint8Array, d?: string): JsonWebKey {
  if (publicKey.length !== 65 || publicKey[0] !== 4) {
    throw new Error('Expected an uncompressed P-256 public key');
  }

  return {
    kty: 'EC',
    crv: 'P-256',
    x: b64urlEncode(publicKey.slice(1, 33)),
    y: b64urlEncode(publicKey.slice(33, 65)),
    ...(d ? { d } : {}),
    ext: true,
  };
}

async function hkdf(
  salt: Uint8Array<ArrayBuffer>,
  ikm: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  length: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** A new VAPID key pair: once per installation. */
export async function generateVapidKeys(): Promise<VapidKeys> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);

  if (!jwk.d) {
    throw new Error('The generated private key has no scalar');
  }

  return { publicKey: b64urlEncode(raw), privateKey: jwk.d };
}

/** VAPID `Authorization` header: an ES256 JWT signed for the push service's origin, valid 12 hours. */
export async function vapidAuthorization(
  endpoint: string,
  keys: VapidKeys,
  subject: string,
  now = Date.now(),
): Promise<string> {
  const header = b64urlEncode(encoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64urlEncode(
    encoder.encode(
      JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject }),
    ),
  );
  const key = await crypto.subtle.importKey(
    'jwk',
    p256Jwk(b64urlDecode(keys.publicKey), keys.privateKey),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  // WebCrypto signs in the r ‖ s form (64 bytes), the one JWS expects.
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    encoder.encode(`${header}.${claims}`),
  );

  return `vapid t=${header}.${claims}.${b64urlEncode(new Uint8Array(signature))}, k=${keys.publicKey}`;
}

/**
 * Encrypts `plaintext` for the subscription (RFC 8291, a single aes128gcm record).
 * `fixed` only serves the tests (the RFC example); the ephemeral key and the salt are random otherwise.
 */
export async function encryptPayload(
  subscription: Pick<PushSubscriptionKeys, 'p256dh' | 'auth'>,
  plaintext: Uint8Array,
  fixed?: { ephemeral: VapidKeys; salt: string },
): Promise<Uint8Array<ArrayBuffer>> {
  const uaPublic = b64urlDecode(subscription.p256dh);
  const authSecret = b64urlDecode(subscription.auth);
  const salt = fixed ? b64urlDecode(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));

  let asPrivate: CryptoKey;
  let asPublic: Uint8Array<ArrayBuffer>;
  if (fixed) {
    asPublic = b64urlDecode(fixed.ephemeral.publicKey);
    asPrivate = await crypto.subtle.importKey(
      'jwk',
      p256Jwk(asPublic, fixed.ephemeral.privateKey),
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      ['deriveBits'],
    );
  } else {
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    asPrivate = pair.privateKey;
    asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  }

  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asPrivate, 256));

  const keyInfo = concat(encoder.encode('WebPush: info\0'), uaPublic, asPublic);
  const ikm = await hkdf(authSecret, ecdhSecret, keyInfo, 32);
  const contentKey = await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12);

  const aes = await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt']);
  // 0x02: delimiter of the last (and only) record, without padding.
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(plaintext, new Uint8Array([2]))),
  );

  // Header: salt (16) ‖ record size 4096 (uint32) ‖ key id length (65) ‖ ephemeral public key.
  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;

  return concat(header, asPublic, ciphertext);
}
