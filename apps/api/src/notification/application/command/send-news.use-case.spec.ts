import type { UserId } from '@wishlist/common';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { NewsRecipient, NewsRepository } from '../../domain/repository/news.repository';

import { uuid } from '@wishlist/common';
import { NotFoundException } from '@znight/http';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { MailTemplate } from '../../../core/mail/mail.type';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';
import { NotificationType } from '../../domain/notification-type.enum';
import { Notifier } from '../notifier';
import { SendNewsUseCase } from './send-news.use-case';
import { beforeEach, describe, expect, it } from 'bun:test';

const recipient = (email: string): NewsRecipient => ({ userId: uuid() as UserId, email });

describe('SendNewsUseCase', () => {
  const newsRepository = createMock<NewsRepository>();
  const userRepository = createMock<UserRepository>();
  const notifier = createMock<Notifier>();
  const webPushSender = createMock<WebPushSender>();

  const [marie, paul] = [recipient('marie@test.fr'), recipient('paul@test.fr')];
  const edition = CURRENT_NEWS_EDITION;

  let useCase: SendNewsUseCase;

  beforeEach(() => {
    newsRepository.findRecipients.mockResolvedValue([marie, paul]);
    newsRepository.claim.mockResolvedValue(true);
    webPushSender.isEnabled.mockReturnValue(true);
    useCase = new SendNewsUseCase(newsRepository, userRepository, notifier, webPushSender, createFrontendRoutes());
  });

  describe('to the next accounts', () => {
    it('should send the news to each of them, with the real links', async () => {
      expect(await useCase.execute({ limit: 2, pauseInMs: 0 })).toEqual({ sent: 2 });

      expect(newsRepository.findRecipients).toHaveBeenCalledWith({ edition, limit: 2 });
      expect(notifier.notify).toHaveBeenCalledTimes(2);
      expect(notifier.notify).toHaveBeenNthCalledWith(1, {
        type: NotificationType.NEWS,
        recipient: marie,
        mail: {
          subject: 'Wishlist fait peau neuve',
          template: MailTemplate.NEWS,
          idempotencyKey: `news/2026-12/${marie.userId}`,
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

      await useCase.execute({ limit: 2, pauseInMs: 0 });

      expect(notifier.notify.mock.calls[0]?.[0].mail.context).toMatchObject({ notificationsUrl: undefined });
    });

    it('should skip who received the edition in the meantime', async () => {
      newsRepository.claim.mockResolvedValueOnce(false);

      expect(await useCase.execute({ limit: 2, pauseInMs: 0 })).toEqual({ sent: 1 });
      expect(notifier.notify).toHaveBeenCalledTimes(1);
      expect(notifier.notify).toHaveBeenCalledWith(expect.objectContaining({ recipient: paul }));
    });

    it('should stop at the first failure, and leave this account for the next time', async () => {
      notifier.notify.mockRejectedValueOnce(new Error('Queue down'));

      await expect(useCase.execute({ limit: 2, pauseInMs: 0 })).rejects.toThrow('Queue down');

      expect(newsRepository.release).toHaveBeenCalledWith({ userId: marie.userId, edition });
      expect(newsRepository.claim).toHaveBeenCalledTimes(1);
    });
  });

  describe('as a test', () => {
    it('should send it to this account only, without a receipt', async () => {
      const user = new UserBuilder().withEmail('ugho@test.fr').build();
      userRepository.findByEmail.mockResolvedValueOnce(user);

      expect(await useCase.execute({ testEmail: 'ugho@test.fr' })).toEqual({ sent: 1 });

      expect(notifier.notify).toHaveBeenCalledTimes(1);
      expect(notifier.notify).toHaveBeenCalledWith(
        expect.objectContaining({ recipient: { userId: user.id, email: 'ugho@test.fr' } }),
      );
      expect(newsRepository.claim).not.toHaveBeenCalled();
    });

    it('should refuse an address without an account', async () => {
      userRepository.findByEmail.mockResolvedValueOnce(undefined);

      await expect(useCase.execute({ testEmail: 'nobody@test.fr' })).rejects.toThrow(NotFoundException);
      expect(notifier.notify).not.toHaveBeenCalled();
    });
  });
});
