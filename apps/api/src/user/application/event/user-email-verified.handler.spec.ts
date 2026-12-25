import type { UserId } from '@wishlist/common';
import type { MailService } from '../../../core/mail/mail.service';

import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { MailTemplate } from '../../../core/mail/mail.type';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';
import { UserEmailVerifiedHandler } from './user-email-verified.handler';
import { describe, expect, it } from 'bun:test';

describe('UserEmailVerifiedHandler', () => {
  const mailService = createMock<MailService>();
  const handler = new UserEmailVerifiedHandler(mailService, createFrontendRoutes());

  it('should welcome the user once', async () => {
    await handler.handle(new UserEmailVerifiedEvent({ userId: 'jean' as UserId, email: 'jean@test.fr' }));

    expect(mailService.sendMail.mock.calls.map(([mail]) => mail)).toEqual([
      expect.objectContaining({
        to: 'jean@test.fr',
        template: MailTemplate.WELCOME_USER,
        idempotencyKey: 'welcome/jean',
        context: { mainUrl: 'https://app.test' },
      }),
    ]);
  });
});
