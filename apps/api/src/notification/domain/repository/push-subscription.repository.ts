import type { PushSubscriptionId, UserId } from '@wishlist/common';
import type { PushSubscription } from '../model/push-subscription.model';

export interface PushSubscriptionRepository {
  newId(): PushSubscriptionId;
  findById(id: PushSubscriptionId): Promise<PushSubscription | undefined>;
  findByEndpoint(endpoint: string): Promise<PushSubscription | undefined>;
  findByUserId(userId: UserId): Promise<PushSubscription[]>;
  findByUserIds(userIds: UserId[]): Promise<PushSubscription[]>;
  countByUserId(userId: UserId): Promise<number>;
  save(subscription: PushSubscription): Promise<void>;
  delete(id: PushSubscriptionId): Promise<void>;
}
