import type { PushMessage, PushResult, PushSubscriptionKeys } from './push.type';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { PushConfig } from './push.config';
import { encryptPayload, type VapidKeys, vapidAuthorization } from './web-push';

/** A day: a phone switched off still gets the message when it comes back. */
const TIME_TO_LIVE_IN_SECONDS = 24 * 60 * 60;
const REQUEST_TIMEOUT_IN_MS = 10_000;

const encoder = new TextEncoder();

/** Sends Web Push messages to the push services (Apple, Google, Mozilla) with the VAPID keys. */
@Injectable()
export class WebPushSender {
  private readonly logger = getLogger(WebPushSender.name);

  constructor(private readonly config: PushConfig) {}

  /** False until the VAPID keys are configured: no push then, every notification goes by email. */
  isEnabled(): boolean {
    return this.keys() !== undefined;
  }

  /** The `applicationServerKey` the browsers subscribe with; undefined when push is off. */
  getPublicKey(): string | undefined {
    return this.keys()?.publicKey;
  }

  private keys(): VapidKeys | undefined {
    const { publicKey, privateKey } = this.config;
    return publicKey && privateKey ? { publicKey, privateKey } : undefined;
  }

  async send(subscription: PushSubscriptionKeys, message: PushMessage): Promise<PushResult> {
    const keys = this.keys();
    if (!keys) {
      this.logger.warn('Push is not configured (VAPID keys missing), message dropped');
      return 'rejected';
    }

    try {
      const body = await encryptPayload(subscription, encoder.encode(JSON.stringify(message)));
      const response = await fetch(subscription.endpoint, {
        method: 'POST',
        headers: {
          authorization: await vapidAuthorization(subscription.endpoint, keys, this.config.subject),
          'content-encoding': 'aes128gcm',
          'content-type': 'application/octet-stream',
          ttl: String(TIME_TO_LIVE_IN_SECONDS),
          urgency: 'normal',
        },
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_IN_MS),
      });

      return await this.toResult(response);
    } catch (error) {
      this.logger.warn('Push request failed', { error, host: hostOf(subscription.endpoint) });
      return 'retry';
    }
  }

  private async toResult(response: Response): Promise<PushResult> {
    if (response.ok) return 'ok';

    // The subscription no longer exists (app uninstalled, notifications turned off).
    if (response.status === 404 || response.status === 410) return 'gone';

    const details = await response.text().catch(() => '');
    const host = hostOf(response.url);

    if (response.status === 429 || response.status >= 500) {
      this.logger.warn('Push service unavailable, will retry', { status: response.status, host, details });
      return 'retry';
    }

    this.logger.error('Push refused by the push service', { status: response.status, host, details });
    return 'rejected';
  }
}

/** Only the push service's host is logged: the endpoint path identifies the device. */
function hostOf(url: string): string | undefined {
  try {
    return new URL(url).host;
  } catch {
    return undefined;
  }
}
