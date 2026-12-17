import type { PushSubscriptionId, UserId } from '@wishlist/common';

import { type PushService, pushServiceOf } from '../push-service.enum';

export type PushSubscriptionProps = {
  id: PushSubscriptionId;
  userId: UserId;
  endpoint: string;
  p256dh: string;
  auth: string;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * A browser subscribed to the push notifications of a user. The endpoint identifies the browser:
 * when another account logs in on the same device and turns push on, the subscription moves to it.
 */
export class PushSubscription {
  public readonly id: PushSubscriptionId;
  public readonly userId: UserId;
  public readonly endpoint: string;
  /** Browser ECDH public key (base64url), to encrypt the messages. */
  public readonly p256dh: string;
  /** Browser authentication secret (base64url). */
  public readonly auth: string;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: PushSubscriptionProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.endpoint = props.endpoint;
    this.p256dh = props.p256dh;
    this.auth = props.auth;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(params: {
    id: PushSubscriptionId;
    userId: UserId;
    endpoint: string;
    p256dh: string;
    auth: string;
  }): PushSubscription {
    const now = new Date();
    return new PushSubscription({ ...params, createdAt: now, updatedAt: now });
  }

  /** The same browser subscribed again, maybe for another account or with renewed keys. */
  renew(params: { userId: UserId; p256dh: string; auth: string }): PushSubscription {
    return new PushSubscription({ ...this, ...params, updatedAt: new Date() });
  }

  belongsTo(userId: UserId): boolean {
    return this.userId === userId;
  }

  /** The push service of the endpoint: the browser family of this device. */
  get service(): PushService {
    return pushServiceOf(this.endpoint);
  }
}
