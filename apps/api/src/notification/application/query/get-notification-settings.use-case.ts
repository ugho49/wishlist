import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';
import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { WebPushSender } from '../../../core/push/web-push.sender';
import { type NotificationPreference } from '../../domain/model/notification-preferences.model';

export type GetNotificationSettingsInput = {
  currentUser: ICurrentUser;
};

export type GetNotificationSettingsOutput = {
  preferences: NotificationPreference[];
  /** Undefined when push is not configured on the server. */
  pushPublicKey?: string;
  pushDeviceCount: number;
};

@Injectable()
export class GetNotificationSettingsUseCase {
  constructor(
    private readonly notificationPreferencesRepository: NotificationPreferencesRepository,
    private readonly pushSubscriptionRepository: PushSubscriptionRepository,
    private readonly webPushSender: WebPushSender,
  ) {}

  async execute(input: GetNotificationSettingsInput): Promise<GetNotificationSettingsOutput> {
    const [preferences, pushDeviceCount] = await Promise.all([
      this.notificationPreferencesRepository.findByUserId(input.currentUser.id),
      this.pushSubscriptionRepository.countByUserId(input.currentUser.id),
    ]);

    return {
      preferences: preferences.all(),
      pushPublicKey: this.webPushSender.getPublicKey(),
      pushDeviceCount,
    };
  }
}
