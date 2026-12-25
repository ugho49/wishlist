import type { UserId } from '@wishlist/common';
import type { MailService } from '../../../core/mail/mail.service';

import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { MailTemplate } from '../../../core/mail/mail.type';
import { EmailChangeVerificationCreatedEvent } from '../../domain/event/email-change-verification-created.event';
import { EmailChangeVerificationCreatedHandler } from './email-change-verification-created.handler';
import { describe, expect, it } from 'bun:test';

describe('EmailChangeVerificationCreatedHandler', () => {
  const mailService = createMock<MailService>();
  const handler = new EmailChangeVerificationCreatedHandler(mailService, createFrontendRoutes());

  it('should ask the new address to confirm, and let the old one refuse', async () => {
    await handler.handle(
      new EmailChangeVerificationCreatedEvent({
        userId: 'jean' as UserId,
        oldEmail: 'old@test.fr',
        newEmail: 'new@test.fr',
        token: 'tok',
        refusalToken: 'no',
      }),
    );

    expect(mailService.sendMail.mock.calls.map(([mail]) => mail)).toEqual([
      expect.objectContaining({
        to: 'new@test.fr',
        template: MailTemplate.CONFIRM_EMAIL_CHANGE,
        context: {
          newEmail: 'new@test.fr',
          url: 'https://app.test/confirm-email-change?email=new%40test.fr&token=tok',
        },
      }),
      expect.objectContaining({
        to: 'old@test.fr',
        template: MailTemplate.EMAIL_CHANGE_NOTIFICATION,
        context: { newEmail: 'new@test.fr', refuseUrl: 'https://app.test/refuse-email-change?token=no' },
      }),
    ]);
  });
});
