import type { UserId } from '@wishlist/common';
import type { MailService } from '../../../core/mail/mail.service';

import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { MailTemplate } from '../../../core/mail/mail.type';
import { EmailVerificationRequestedEvent } from '../../domain/event/email-verification-requested.event';
import { EmailVerificationRequestedHandler } from './email-verification-requested.handler';
import { describe, expect, it } from 'bun:test';

describe('EmailVerificationRequestedHandler', () => {
  const mailService = createMock<MailService>();
  const handler = new EmailVerificationRequestedHandler(mailService, createFrontendRoutes());

  it('should send the code, and a link that types it', async () => {
    await handler.handle(
      new EmailVerificationRequestedEvent({
        userId: 'jean' as UserId,
        email: 'jean@test.fr',
        verificationCode: '204817',
      }),
    );

    expect(mailService.sendMail.mock.calls.map(([mail]) => mail)).toEqual([
      expect.objectContaining({
        to: 'jean@test.fr',
        template: MailTemplate.VERIFY_EMAIL,
        context: { verificationCode: '204817', url: 'https://app.test/verify-email?code=204817' },
      }),
    ]);
  });
});
