import type { UserId } from '@wishlist/common';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';

import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { LinkSigner } from '../../../auth/infrastructure/link-signer';
import { NotificationChannel } from '../../domain/notification-channel.enum';
import { type NotificationType } from '../../domain/notification-type.enum';

export type TurnOffNotificationInput = {
  type: NotificationType;
  token: string;
};

/**
 * Turns a notification off from the link of its email, without signing in. Off everywhere, push included: with push
 * alone, the emails would come back the day no device is subscribed any more.
 */
@Injectable()
export class TurnOffNotificationUseCase {
  private readonly logger = getLogger(TurnOffNotificationUseCase.name);

  constructor(
    private readonly linkSigner: LinkSigner,
    private readonly userRepository: UserRepository,
    private readonly notificationPreferencesRepository: NotificationPreferencesRepository,
  ) {}

  async execute({ type, token }: TurnOffNotificationInput): Promise<void> {
    const userId = this.linkSigner.verify(`notification:${type}`, token) as UserId | undefined;
    const user = userId && (await this.userRepository.findById(userId));
    if (!user) throw new NotFoundException('Notification link not found');

    const preferences = await this.notificationPreferencesRepository.findByUserId(user.id);

    this.logger.info('Turning a notification off from its email...', { userId: user.id, type });
    await this.notificationPreferencesRepository.save(preferences.withChannel(type, NotificationChannel.NONE));
  }
}
