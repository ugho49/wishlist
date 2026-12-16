import type { PushSubscriptionId, UserId } from '@wishlist/common';

import { uuid } from '@wishlist/common';

import { PushSubscription } from '../../src/notification/domain/model/push-subscription.model';

type PushSubscriptionBuilderData = {
  userId: UserId;
  endpoint: string;
  p256dh: string;
  auth: string;
};

export class PushSubscriptionBuilder {
  private readonly data: PushSubscriptionBuilderData = {
    userId: uuid() as UserId,
    endpoint: `https://fcm.googleapis.com/fcm/send/${uuid()}`,
    p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  };

  withUserId(userId: UserId): this {
    this.data.userId = userId;
    return this;
  }

  withEndpoint(endpoint: string): this {
    this.data.endpoint = endpoint;
    return this;
  }

  build(): PushSubscription {
    return PushSubscription.create({ id: uuid() as PushSubscriptionId, ...this.data });
  }
}
