import type { UserPasswordVerificationId } from '@wishlist/common';
import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserPasswordVerificationRepository } from '../../domain/repository/user-password-verification.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { PasswordResetRequestedEvent } from '../../domain/event/password-reset-requested.event';
import { User } from '../../domain/model/user.model';
import { CreatePasswordVerificationUseCase } from './create-password-verification.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('CreatePasswordVerificationUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const verificationEntityRepository = createMock<UserPasswordVerificationRepository>();
  const eventBus = createMock<EventPublisher>();
  const config = {
    resetPasswordTokenDurationInMinutes: 15,
    emailChangeVerificationTokenDurationInMinutes: 60,
  };

  let useCase: CreatePasswordVerificationUseCase;
  let user: User;
  let verificationId: UserPasswordVerificationId;

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    verificationId = uuid() as UserPasswordVerificationId;

    userRepository.findByEmail.mockResolvedValue(user);
    verificationEntityRepository.newId.mockReturnValue(verificationId);

    useCase = new CreatePasswordVerificationUseCase(userRepository, verificationEntityRepository, config, eventBus);
  });

  it('should answer without error nor email when the email has no account', async () => {
    userRepository.findByEmail.mockResolvedValueOnce(undefined);

    await expect(useCase.execute({ email: 'unknown@test.fr' })).resolves.toBeUndefined();
    expect(verificationEntityRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should save the hash of a new code and email the code itself', async () => {
    await useCase.execute({ email: user.email });

    expect(verificationEntityRepository.save).toHaveBeenCalledTimes(1);
    const saved = verificationEntityRepository.save.mock.calls[0]?.[0];
    expect(saved?.id).toBe(verificationId);
    expect(saved?.user.id).toBe(user.id);
    const event = eventBus.publish.mock.calls[0]?.[0] as PasswordResetRequestedEvent;
    expect(event).toBeInstanceOf(PasswordResetRequestedEvent);
    expect(event.email).toBe(user.email);
    expect(event.token).toMatch(/^[0-9a-z]{20}$/);
    expect(saved?.tokenHash).not.toContain(event.token);
    expect(saved?.matches(event.token)).toBe(true);
  });
});
