import { Config, Env, Secret } from '@znight/config';

/**
 * Web Push (VAPID) keys. Generate them once per installation and never change them: the
 * subscriptions of the devices are bound to the public key. Unset, push is off and every
 * notification goes by email.
 */
@Config()
export class PushConfig {
  /** Uncompressed P-256 public key (65 bytes) in base64url: the browser's `applicationServerKey`. */
  @Env('VAPID_PUBLIC_KEY') publicKey?: string;
  /** P-256 private scalar (32 bytes) in base64url. */
  @Secret('VAPID_PRIVATE_KEY') privateKey?: string;
  /** Contact sent to the push services in the VAPID token (Apple requires one): `mailto:` or `https:`. */
  @Env('VAPID_SUBJECT') subject = 'mailto:contact@wishlistapp.fr';
}
