import type { UserId } from '@wishlist/common';
import type { MailService } from '../../../core/mail/mail.service';

import { createMock } from '../../../../test-utils/mocks';
import { MailTemplate } from '../../../core/mail/mail.type';
import { EmailChangedEvent } from '../../domain/event/email-changed.event';
import { EmailChangedhandler } from './email-changed.handler';
import { describe, expect, it } from 'bun:test';

describe('EmailChangedhandler', () => {
  const mailService = createMock<MailService>();
  const handler = new EmailChangedhandler(mailService);

  it('should tell both addresses', async () => {
    await handler.handle(
      new EmailChangedEvent({ userId: 'jean' as UserId, oldEmail: 'old@test.fr', newEmail: 'new@test.fr' }),
    );

    expect(mailService.sendMail.mock.calls.map(([mail]) => mail)).toEqual([
      expect.objectContaining({
        to: 'old@test.fr',
        template: MailTemplate.EMAIL_CHANGED_CONFIRMATION,
        context: { newEmail: 'new@test.fr' },
      }),
      expect.objectContaining({
        to: 'new@test.fr',
        template: MailTemplate.EMAIL_CHANGED_SUCCESS,
        context: { email: 'new@test.fr' },
      }),
    ]);
  });
});
