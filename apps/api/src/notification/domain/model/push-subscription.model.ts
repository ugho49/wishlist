import type { PushSubscriptionId, UserId } from '@wishlist/common';

import { type ParsedSessionDevice, parseUserAgent } from '../../../user/infrastructure/user-agent.parser';
import { type PushService, pushServiceOf } from '../push-service.enum';

/** Longest user agent kept (the column size): longer ones are cut, the device is read before. */
const USER_AGENT_MAX_LENGTH = 1000;

export type PushSubscriptionProps = {
  id: PushSubscriptionId;
  userId: UserId;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
  device: ParsedSessionDevice;
  createdAt: Date;
  updatedAt: Date;
};

type BrowserState = {
  p256dh: string;
  auth: string;
  userAgent?: string;
};

/**
 * A browser subscribed to the push notifications of a user. The endpoint identifies the browser:
 * when another account turns push on in the same browser, the subscription moves to it.
 */
export class PushSubscription {
  public readonly id: PushSubscriptionId;
  public readonly userId: UserId;
  public readonly endpoint: string;
  /** Browser ECDH public key (base64url), to encrypt the messages. */
  public readonly p256dh: string;
  /** Browser authentication secret (base64url). */
  public readonly auth: string;
  /** Read from the request that sent the subscription, never from the client's input. */
  public readonly userAgent?: string;
  /** The device read from the user agent, to tell the user's devices apart. */
  public readonly device: ParsedSessionDevice;
  public readonly createdAt: Date;
  /** Last time this browser sent its subscription: once per visit while push is on. */
  public readonly updatedAt: Date;

  constructor(props: PushSubscriptionProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.endpoint = props.endpoint;
    this.p256dh = props.p256dh;
    this.auth = props.auth;
    this.userAgent = props.userAgent;
    this.device = props.device;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(params: { id: PushSubscriptionId; userId: UserId; endpoint: string } & BrowserState): PushSubscription {
    const now = new Date();
    return new PushSubscription({
      id: params.id,
      userId: params.userId,
      endpoint: params.endpoint,
      ...PushSubscription.browserState(params),
      createdAt: now,
      updatedAt: now,
    });
  }

  /** The user turned push on again in this browser, maybe after another account did. */
  renew(params: { userId: UserId } & BrowserState): PushSubscription {
    return new PushSubscription({
      ...this,
      userId: params.userId,
      ...PushSubscription.browserState(params),
      updatedAt: new Date(),
    });
  }

  /**
   * The browser came back with push still on: its keys and its user agent may have changed. A request
   * without user agent keeps the device already known.
   */
  refresh(params: BrowserState): PushSubscription {
    const browserState = params.userAgent
      ? PushSubscription.browserState(params)
      : { p256dh: params.p256dh, auth: params.auth };
    return new PushSubscription({ ...this, ...browserState, updatedAt: new Date() });
  }

  belongsTo(userId: UserId): boolean {
    return this.userId === userId;
  }

  /** The push service of the endpoint: the browser family of this device. */
  get service(): PushService {
    return pushServiceOf(this.endpoint);
  }

  private static browserState(params: BrowserState): Pick<PushSubscriptionProps, keyof BrowserState | 'device'> {
    return {
      p256dh: params.p256dh,
      auth: params.auth,
      userAgent: params.userAgent?.slice(0, USER_AGENT_MAX_LENGTH) || undefined,
      device: parseUserAgent(params.userAgent),
    };
  }
}
