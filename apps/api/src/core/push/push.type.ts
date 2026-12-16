import type { PushSubscriptionId } from '@wishlist/common';

/** What the service worker (apps/front/public/sw.js) shows. */
export type PushMessage = {
  title: string;
  body: string;
  /** Opened on click: an absolute URL of the frontend. */
  url?: string;
  /** A new notification with the same tag replaces the previous one on the device. */
  tag?: string;
};

/** A browser's subscription, as `PushManager.subscribe()` returns it. */
export type PushSubscriptionKeys = {
  endpoint: string;
  /** Browser ECDH public key (base64url), to encrypt the message. */
  p256dh: string;
  /** Browser authentication secret (base64url). */
  auth: string;
};

/**
 * - ok: delivered to the push service
 * - gone: the subscription expired or was revoked (404 / 410), forget it
 * - rejected: the push service refused this message for good (bad request, payload too large...)
 * - retry: network error, rate limit or push service failure, worth retrying later
 */
export type PushResult = 'ok' | 'gone' | 'rejected' | 'retry';

/** Job of the push queue: one message for one device. */
export type PushJobPayload = {
  subscriptionId: PushSubscriptionId;
  message: PushMessage;
};
