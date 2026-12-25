import type { EmailFooterContent } from '@wishlist/mail';

import { MailTemplate } from '../mail.type';
import { getMailPayloadFromMailOptions } from './mail-provider.utils';
import { describe, expect, it } from 'bun:test';

describe('getMailPayloadFromMailOptions', () => {
  const headersWith = async (footer?: EmailFooterContent) => {
    const { headers } = await getMailPayloadFromMailOptions({
      to: 'tom@test.fr',
      subject: 'Test',
      template: MailTemplate.WELCOME_USER,
      context: { mainUrl: 'https://app.test' },
      footer,
    });
    return headers;
  };
  const settingsUrl = 'https://app.test/settings';

  it('should let the mailbox offer to stop the emails that can be', async () => {
    expect(await headersWith({ audience: 'user', settingsUrl, unsubscribeUrl: 'https://app.test/stop' })).toEqual({
      'List-Unsubscribe': '<https://app.test/stop>',
    });
    expect(
      await headersWith({
        audience: 'guest',
        invitedBy: 'Marie',
        eventTitle: 'Noël',
        removeUrl: 'https://app.test/remove',
        privacyUrl: 'https://app.test/privacy',
      }),
    ).toEqual({ 'List-Unsubscribe': '<https://app.test/remove>' });
  });

  it('should not offer it for the others', async () => {
    expect(await headersWith({ audience: 'user', settingsUrl })).toEqual({});
    expect(await headersWith()).toEqual({});
  });
});
