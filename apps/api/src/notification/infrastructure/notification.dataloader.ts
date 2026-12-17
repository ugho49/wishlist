import type { BatchLoad } from '@znight/graphql';

import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { type NotificationPreference, type PushDevice } from '../../gql/generated-types';
import { GetNotificationPreferencesByUserIdsUseCase } from '../application/query/get-notification-preferences-by-user-ids.use-case';
import { GetPushSubscriptionsByUserIdsUseCase } from '../application/query/get-push-subscriptions-by-user-ids.use-case';
import { NotificationPreferences } from '../domain/model/notification-preferences.model';
import { notificationMapper } from './notification.mapper';

@Injectable()
export class PushDevicesByUserId implements BatchLoad<UserId, PushDevice[]> {
  constructor(private readonly getPushSubscriptionsByUserIdsUseCase: GetPushSubscriptionsByUserIdsUseCase) {}

  async load(userIds: readonly UserId[]): Promise<readonly PushDevice[][]> {
    const subscriptionsByUser = await this.getPushSubscriptionsByUserIdsUseCase.execute({ userIds: [...userIds] });
    return userIds.map(id => (subscriptionsByUser.get(id) ?? []).map(notificationMapper.toGqlPushDevice));
  }
}

@Injectable()
export class NotificationPreferencesByUserId implements BatchLoad<UserId, NotificationPreference[]> {
  constructor(
    private readonly getNotificationPreferencesByUserIdsUseCase: GetNotificationPreferencesByUserIdsUseCase,
  ) {}

  async load(userIds: readonly UserId[]): Promise<readonly NotificationPreference[][]> {
    const preferencesByUser = await this.getNotificationPreferencesByUserIdsUseCase.execute({ userIds: [...userIds] });
    return userIds.map(id =>
      (preferencesByUser.get(id) ?? NotificationPreferences.defaults(id))
        .all()
        .map(notificationMapper.toGqlNotificationPreference),
    );
  }
}
