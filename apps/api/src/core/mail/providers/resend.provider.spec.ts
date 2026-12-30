import type { MailConfig } from '../mail.config';

import { type MailPayload, MailQuotaExceededError, MailTemplate } from '../mail.type';
import { ResendMailProvider } from './resend.provider';
import { afterEach, describe, expect, it, spyOn } from 'bun:test';

describe('ResendMailProvider', () => {
  const provider = new ResendMailProvider({ resendApiKey: 're_test' } as MailConfig);
  const fetchSpy = spyOn(globalThis, 'fetch');
  const mail: MailPayload = {
    to: 'lea@test.fr',
    subject: 'Votre code de confirmation',
    template: MailTemplate.VERIFY_EMAIL,
    context: { verificationCode: '123456', url: 'https://app.test/verify-email' },
  };

  const refuseWith = (statusCode: number, name: string) =>
    fetchSpy.mockResolvedValueOnce(Response.json({ statusCode, name, message: 'Refused' }, { status: statusCode }));

  afterEach(() => {
    fetchSpy.mockClear();
  });

  it.each(['daily_quota_exceeded', 'monthly_quota_exceeded'])(
    'should tell when the quota is reached: %s',
    async name => {
      refuseWith(429, name);

      await expect(provider.send(mail)).rejects.toBeInstanceOf(MailQuotaExceededError);
    },
  );

  it.each([
    [429, 'rate_limit_exceeded'],
    [422, 'validation_error'],
    [500, 'internal_server_error'],
  ])('should not take another refusal for the quota: %d %s', async (statusCode, name) => {
    refuseWith(statusCode, name);

    await expect(provider.send(mail)).rejects.not.toBeInstanceOf(MailQuotaExceededError);
  });

  it('should send the email', async () => {
    fetchSpy.mockResolvedValueOnce(Response.json({ id: 'mail-1' }));

    await provider.send(mail);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
