import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { type NotificationPreference } from '../../domain/model/notification-preferences.model';
import { type NotificationChannel } from '../../domain/notification-channel.enum';
import { type NotificationType } from '../../domain/notification-type.enum';

export type UpdateNotificationPreferenceInput = {
  currentUser: ICurrentUser;
  type: NotificationType;
  channel: NotificationChannel;
};

export type UpdateNotificationPreferenceOutput = {
  preference: NotificationPreference;
};

@Injectable()
export class UpdateNotificationPreferenceUseCase {
  private readonly logger = getLogger(UpdateNotificationPreferenceUseCase.name);

  constructor(private readonly notificationPreferencesRepository: NotificationPreferencesRepository) {}

  async execute(input: UpdateNotificationPreferenceInput): Promise<UpdateNotificationPreferenceOutput> {
    const { currentUser, type, channel } = input;

    const preferences = await this.notificationPreferencesRepository.findByUserId(currentUser.id);
    const updated = preferences.withChannel(type, channel);

    this.logger.info('Saving notification preference...', { userId: currentUser.id, type, channel });
    await this.notificationPreferencesRepository.save(updated);

    return { preference: { type, channel: updated.channelFor(type) } };
  }
}
