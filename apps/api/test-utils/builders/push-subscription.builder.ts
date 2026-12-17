import type { PushSubscriptionId, UserId } from '@wishlist/common';

import { uuid } from '@wishlist/common';

import { PushSubscription } from '../../src/notification/domain/model/push-subscription.model';

type PushSubscriptionBuilderData = {
  userId: UserId;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
};

export const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

export class PushSubscriptionBuilder {
  private readonly data: PushSubscriptionBuilderData = {
    userId: uuid() as UserId,
    endpoint: `https://fcm.googleapis.com/fcm/send/${uuid()}`,
    p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    auth: 'BTBZMqHH6r4Tts7J_aSIgg',
    userAgent: IPHONE_USER_AGENT,
  };

  withUserId(userId: UserId): this {
    this.data.userId = userId;
    return this;
  }

  withEndpoint(endpoint: string): this {
    this.data.endpoint = endpoint;
    return this;
  }

  withUserAgent(userAgent: string | undefined): this {
    this.data.userAgent = userAgent;
    return this;
  }

  build(): PushSubscription {
    return PushSubscription.create({ id: uuid() as PushSubscriptionId, ...this.data });
  }
}
