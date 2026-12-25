import type { UserId } from '@wishlist/common';

import { uuid } from '@wishlist/common';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { NotificationChannel } from '../notification-channel.enum';
import { NotificationType } from '../notification-type.enum';
import { canBeDisabled, DEFAULT_NOTIFICATION_CHANNEL, NotificationPreferences } from './notification-preferences.model';
import { beforeEach, describe, expect, it } from 'bun:test';

describe('NotificationPreferences', () => {
  let userId: UserId;

  beforeEach(() => {
    userId = uuid() as UserId;
  });

  it('should send every notification by email and push by default', () => {
    const preferences = NotificationPreferences.defaults(userId);

    expect(DEFAULT_NOTIFICATION_CHANNEL).toBe(NotificationChannel.EMAIL_AND_PUSH);
    expect(preferences.all()).toEqual([
      { type: NotificationType.ADDED_TO_EVENT, channel: NotificationChannel.EMAIL_AND_PUSH },
      { type: NotificationType.WISHLIST_REMINDER, channel: NotificationChannel.EMAIL_AND_PUSH },
      { type: NotificationType.NEW_ITEMS, channel: NotificationChannel.EMAIL_AND_PUSH },
      { type: NotificationType.ADDED_AS_CO_OWNER, channel: NotificationChannel.EMAIL_AND_PUSH },
      { type: NotificationType.SECRET_SANTA, channel: NotificationChannel.EMAIL_AND_PUSH },
      { type: NotificationType.BIRTHDAY_REMINDER, channel: NotificationChannel.EMAIL_AND_PUSH },
      { type: NotificationType.NEWS, channel: NotificationChannel.EMAIL_AND_PUSH },
    ]);
    expect(preferences.stored()).toEqual([]);
  });

  it('should change one channel without touching the others', () => {
    const preferences = NotificationPreferences.defaults(userId).withChannel(
      NotificationType.SECRET_SANTA,
      NotificationChannel.PUSH,
    );

    expect(preferences.channelFor(NotificationType.SECRET_SANTA)).toBe(NotificationChannel.PUSH);
    expect(preferences.channelFor(NotificationType.NEW_ITEMS)).toBe(NotificationChannel.EMAIL_AND_PUSH);
    expect(preferences.stored()).toEqual([{ type: NotificationType.SECRET_SANTA, channel: NotificationChannel.PUSH }]);
  });

  it('should keep the original preferences unchanged', () => {
    const original = NotificationPreferences.defaults(userId);

    original.withChannel(NotificationType.NEW_ITEMS, NotificationChannel.EMAIL);

    expect(original.channelFor(NotificationType.NEW_ITEMS)).toBe(NotificationChannel.EMAIL_AND_PUSH);
  });

  it.each([NotificationType.NEW_ITEMS, NotificationType.BIRTHDAY_REMINDER, NotificationType.NEWS])(
    'should allow turning %s off',
    type => {
      expect(canBeDisabled(type)).toBe(true);
      expect(
        NotificationPreferences.defaults(userId).withChannel(type, NotificationChannel.NONE).channelFor(type),
      ).toBe(NotificationChannel.NONE);
    },
  );

  it.each([
    NotificationType.ADDED_TO_EVENT,
    NotificationType.WISHLIST_REMINDER,
    NotificationType.ADDED_AS_CO_OWNER,
    NotificationType.SECRET_SANTA,
  ])('should refuse turning %s off', type => {
    expect(canBeDisabled(type)).toBe(false);
    expect(() => NotificationPreferences.defaults(userId).withChannel(type, NotificationChannel.NONE)).toThrow(
      BusinessRuleException,
    );
  });
});
