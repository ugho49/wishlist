import type { UserEmailVerificationRepository } from '../domain/repository/user-email-verification.repository';

import { EventPublisher } from '@znight/events';

import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { createMock } from '../../../test-utils/mocks';
import { EmailVerificationRequestedEvent } from '../domain/event/email-verification-requested.event';
import { UserEmailVerification } from '../domain/model/user-email-verification.model';
import { EmailVerificationCode } from './email-verification-code';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('EmailVerificationCode', () => {
  const emailVerificationRepository = createMock<UserEmailVerificationRepository>();
  const eventBus = createMock<EventPublisher>();
  const emailVerificationCode = new EmailVerificationCode(emailVerificationRepository, eventBus);
  const user = new UserBuilder().withEmail('lea@test.fr').withUnverifiedEmail().build();

  beforeEach(() => {
    mock.clearAllMocks();
    emailVerificationRepository.findByUserId.mockResolvedValue(undefined);
  });

  it('should save a code of 6 digits, unreadable and valid for an hour', async () => {
    const code = await emailVerificationCode.create(user);

    const saved = emailVerificationRepository.save.mock.calls[0]![0];
    expect(code).toMatch(/^\d{6}$/);
    expect(saved.userId).toBe(user.id);
    expect(saved.codeHash).not.toContain(code);
    expect(saved.expiredAt.getTime()).toBeWithin(Date.now() + 59 * 60_000, Date.now() + 61 * 60_000);

    emailVerificationRepository.findByUserId.mockResolvedValue(saved);
    expect(await emailVerificationCode.isValid(user, code)).toBe(true);
    expect(await emailVerificationCode.isValid(user, code === '000000' ? '000001' : '000000')).toBe(false);
  });

  it('should refuse an expired code, or any code when none was made', async () => {
    const code = await emailVerificationCode.create(user);
    expect(await emailVerificationCode.isValid(user, code)).toBe(false);

    const saved = emailVerificationRepository.save.mock.calls[0]![0];
    emailVerificationRepository.findByUserId.mockResolvedValue(
      new UserEmailVerification({ ...saved, expiredAt: new Date(Date.now() - 1000) }),
    );
    expect(await emailVerificationCode.isValid(user, code)).toBe(false);
  });

  it('should send the code to the address of the account', async () => {
    await emailVerificationCode.send(user, '204817');

    expect(eventBus.publish).toHaveBeenCalledExactlyOnceWith(
      new EmailVerificationRequestedEvent({ userId: user.id, email: 'lea@test.fr', verificationCode: '204817' }),
    );
  });
});
