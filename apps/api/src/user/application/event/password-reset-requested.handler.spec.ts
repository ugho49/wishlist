import type { MailService } from '../../../core/mail/mail.service';

import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { MailTemplate } from '../../../core/mail/mail.type';
import { PasswordResetRequestedEvent } from '../../domain/event/password-reset-requested.event';
import { PasswordResetRequestedHandler } from './password-reset-requested.handler';
import { describe, expect, it } from 'bun:test';

describe('PasswordResetRequestedHandler', () => {
  const mailService = createMock<MailService>();
  const handler = new PasswordResetRequestedHandler(mailService, createFrontendRoutes());

  it('should link to the choice of a new password', async () => {
    await handler.handle(new PasswordResetRequestedEvent({ email: 'jean@test.fr', token: 'tok' }));

    expect(mailService.sendMail.mock.calls.map(([mail]) => mail)).toEqual([
      expect.objectContaining({
        to: 'jean@test.fr',
        template: MailTemplate.RESET_PASSWORD,
        context: { url: 'https://app.test/forgot-password/renew?email=jean%40test.fr&token=tok' },
      }),
    ]);
  });
});
