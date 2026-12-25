import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@znight/core';

import { AuthConfig } from './auth.config';

/** What a link gives the right to do. A token made for one of them is worth nothing for another. */
export type LinkPurpose = 'guest' | `notification:${string}`;

/**
 * Signs the links of the emails that work without signing in, and that nothing in the database remembers: the token
 * is the id it is about and its signature. It never expires, so it must only open what is harmless to do.
 */
@Injectable()
export class LinkSigner {
  /** Its own key, derived from the secret of the sessions: neither signature can stand for the other. */
  private readonly key: Uint8Array;

  constructor(config: AuthConfig) {
    this.key = new Uint8Array(hkdfSync('sha256', config.accessTokenSecret, '', 'wishlist-email-links', 32));
  }

  sign(purpose: LinkPurpose, id: string): string {
    return `${id}.${this.signatureOf(purpose, id).toString('base64url')}`;
  }

  /** The id the token is about, or undefined when it was not signed here for this purpose. */
  verify(purpose: LinkPurpose, token: string): string | undefined {
    const separator = token.lastIndexOf('.');
    const id = token.slice(0, separator);
    const signature = Buffer.from(token.slice(separator + 1), 'base64url');
    const expected = this.signatureOf(purpose, id);

    return signature.length === expected.length && timingSafeEqual(signature, expected) ? id : undefined;
  }

  private signatureOf(purpose: LinkPurpose, id: string): Buffer {
    return createHmac('sha256', this.key).update(`${purpose}:${id}`).digest();
  }
}
