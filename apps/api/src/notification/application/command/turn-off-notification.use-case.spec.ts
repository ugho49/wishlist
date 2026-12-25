import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';

import { NotFoundException } from '@znight/http';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createLinkSigner } from '../../../../test-utils/mail-footers';
import { createMock } from '../../../../test-utils/mocks';
import { NotificationPreferences } from '../../domain/model/notification-preferences.model';
import { NotificationChannel } from '../../domain/notification-channel.enum';
import { NotificationType } from '../../domain/notification-type.enum';
import { TurnOffNotificationUseCase } from './turn-off-notification.use-case';
import { beforeEach, describe, expect, it } from 'bun:test';

describe('TurnOffNotificationUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const preferencesRepository = createMock<NotificationPreferencesRepository>();
  const signer = createLinkSigner();
  const useCase = new TurnOffNotificationUseCase(signer, userRepository, preferencesRepository);

  const user = new UserBuilder().build();
  const token = signer.sign('notification:new_items', user.id);

  beforeEach(() => {
    userRepository.findById.mockResolvedValue(user);
    preferencesRepository.findByUserId.mockResolvedValue(
      NotificationPreferences.defaults(user.id).withChannel(NotificationType.SECRET_SANTA, NotificationChannel.PUSH),
    );
  });

  it('should turn the notification of the email off, and keep the other choices', async () => {
    await useCase.execute({ type: NotificationType.NEW_ITEMS, token });

    const saved = preferencesRepository.save.mock.calls[0]?.[0];
    expect(saved?.userId).toBe(user.id);
    expect(saved?.stored()).toEqual([
      { type: NotificationType.SECRET_SANTA, channel: NotificationChannel.PUSH },
      { type: NotificationType.NEW_ITEMS, channel: NotificationChannel.NONE },
    ]);
  });

  it.each([
    ['for another notification', NotificationType.BIRTHDAY_REMINDER, token],
    ['that was not signed here', NotificationType.NEW_ITEMS, `${user.id}.forged`],
  ])('should refuse a link %s', async (_, type, wrongToken) => {
    await expect(useCase.execute({ type, token: wrongToken })).rejects.toThrow(NotFoundException);
    expect(preferencesRepository.save).not.toHaveBeenCalled();
  });

  it('should refuse the link of an account deleted since', async () => {
    userRepository.findById.mockResolvedValue(undefined);

    await expect(useCase.execute({ type: NotificationType.NEW_ITEMS, token })).rejects.toThrow(NotFoundException);
    expect(preferencesRepository.save).not.toHaveBeenCalled();
  });
});
