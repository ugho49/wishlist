import type { UserId } from '@wishlist/common';

import { uuid } from '@wishlist/common';

import { createFrontendRoutes } from '../../../test-utils/frontend-routes';
import { createMock } from '../../../test-utils/mocks';
import { MailTemplate } from '../../core/mail/mail.type';
import { WebPushSender } from '../../core/push/web-push.sender';
import { NotificationType } from '../domain/notification-type.enum';
import { NewsSender } from './news-sender';
import { Notifier } from './notifier';
import { beforeEach, describe, expect, it } from 'bun:test';

describe('NewsSender', () => {
  const notifier = createMock<Notifier>();
  const webPushSender = createMock<WebPushSender>();
  const recipient = { userId: uuid() as UserId, email: 'marie@test.fr' };

  let sender: NewsSender;

  beforeEach(() => {
    webPushSender.isEnabled.mockReturnValue(true);
    sender = new NewsSender(notifier, webPushSender, createFrontendRoutes());
  });

  it('should send the edition as a notification that can be turned off, with the real links', async () => {
    await sender.send(recipient, 'key');

    expect(notifier.notify).toHaveBeenCalledTimes(1);
    expect(notifier.notify).toHaveBeenCalledWith({
      type: NotificationType.NEWS,
      recipient,
      mail: {
        subject: 'Wishlist fait peau neuve',
        template: MailTemplate.NEWS,
        idempotencyKey: 'key',
        context: {
          appUrl: 'https://app.test',
          publicListUrl: 'https://app.test/lists/new',
          secretSantaUrl: 'https://app.test/secret-santas/new',
          notificationsUrl: 'https://app.test/user/profile?tab=notifications',
          termsUrl: 'https://app.test/terms',
          privacyUrl: 'https://app.test/privacy',
        },
      },
      push: expect.objectContaining({ title: 'Wishlist fait peau neuve', url: 'https://app.test' }),
    });
  });

  it('should not announce the push notifications when the server sends none', async () => {
    webPushSender.isEnabled.mockReturnValue(false);

    await sender.send(recipient);

    expect(notifier.notify.mock.calls[0]?.[0].mail.context).toMatchObject({ notificationsUrl: undefined });
  });
});
