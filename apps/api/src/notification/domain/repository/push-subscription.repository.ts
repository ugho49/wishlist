import type { PushSubscriptionId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { PushSubscription } from '../model/push-subscription.model';

export interface PushSubscriptionRepository {
  newId(): PushSubscriptionId;
  findById(id: PushSubscriptionId): Promise<PushSubscription | undefined>;
  findByEndpoint(endpoint: string): Promise<PushSubscription | undefined>;
  findByUserId(userId: UserId): Promise<PushSubscription[]>;
  findByUserIds(userIds: UserId[]): Promise<PushSubscription[]>;
  /** The devices of the admins of the site, whatever they chose for their notifications. */
  findByAdmins(): Promise<PushSubscription[]>;
  save(subscription: PushSubscription): Promise<void>;
  delete(id: PushSubscriptionId): Promise<void>;
  deleteByUserId(userId: UserId, tx?: DrizzleTransaction): Promise<void>;
}
