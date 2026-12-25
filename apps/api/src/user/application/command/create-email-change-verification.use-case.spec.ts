import type { UserEmailChangeVerificationId, UserSessionId } from '@wishlist/common';
import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { UserEmailChangeVerificationBuilder } from '../../../../test-utils/builders/user-email-change-verification.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { hashToken } from '../../../core/common/random-token';
import { EmailChangeVerificationCreatedEvent } from '../../domain/event/email-change-verification-created.event';
import { User } from '../../domain/model/user.model';
import { IdentityConfirmation } from '../identity-confirmation';
import { CreateEmailChangeVerificationUseCase } from './create-email-change-verification.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

const PASSWORD = 'Secret123!';

describe('CreateEmailChangeVerificationUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const identityConfirmation = createMock<IdentityConfirmation>();
  const emailChangeVerificationRepository = createMock<UserEmailChangeVerificationRepository>();
  const eventBus = createMock<EventPublisher>();
  const config = {
    resetPasswordTokenDurationInMinutes: 15,
    emailChangeVerificationTokenDurationInMinutes: 60,
  };

  let useCase: CreateEmailChangeVerificationUseCase;
  let user: User;
  let verificationId: UserEmailChangeVerificationId;

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    verificationId = uuid() as UserEmailChangeVerificationId;

    userRepository.findByIdOrFail.mockResolvedValue(user);
    userRepository.findByEmail.mockResolvedValue(undefined);
    emailChangeVerificationRepository.findByUserId.mockResolvedValue([]);
    emailChangeVerificationRepository.newId.mockReturnValue(verificationId);

    useCase = new CreateEmailChangeVerificationUseCase(
      userRepository,
      emailChangeVerificationRepository,
      identityConfirmation,
      config,
      eventBus,
    );
  });

  it('should reject when the new email is the same as the current email', async () => {
    await expect(
      useCase.execute({ currentUser: toCurrentUser(user), newEmail: 'Jean@test.fr', password: PASSWORD }),
    ).rejects.toMatchObject({ code: 'EMAIL_UNCHANGED' });
    expect(emailChangeVerificationRepository.save).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should reject when the new email is already taken', async () => {
    userRepository.findByEmail.mockResolvedValueOnce(new UserBuilder().withEmail('taken@test.fr').build());

    await expect(
      useCase.execute({ currentUser: toCurrentUser(user), newEmail: 'taken@test.fr', password: PASSWORD }),
    ).rejects.toMatchObject({ code: 'EMAIL_ALREADY_TAKEN' });
    expect(emailChangeVerificationRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when an email change request is already pending', async () => {
    emailChangeVerificationRepository.findByUserId.mockResolvedValueOnce([
      new UserEmailChangeVerificationBuilder().withUser(user).build(),
    ]);

    await expect(
      useCase.execute({ currentUser: toCurrentUser(user), newEmail: 'new@test.fr', password: PASSWORD }),
    ).rejects.toMatchObject({
      code: 'EMAIL_CHANGE_ALREADY_PENDING',
    });
    expect(emailChangeVerificationRepository.save).not.toHaveBeenCalled();
  });

  it('should create a verification when previous ones are expired', async () => {
    emailChangeVerificationRepository.findByUserId.mockResolvedValueOnce([
      new UserEmailChangeVerificationBuilder().withUser(user).expired().build(),
    ]);

    const sessionId = uuid() as UserSessionId;
    await useCase.execute({
      currentUser: { ...toCurrentUser(user), sessionId },
      newEmail: 'NEW@test.fr',
      password: PASSWORD,
    });

    expect(emailChangeVerificationRepository.save).toHaveBeenCalledTimes(1);
    const saved = emailChangeVerificationRepository.save.mock.calls[0]?.[0];
    expect(saved?.id).toBe(verificationId);
    expect(saved?.newEmail).toBe('new@test.fr');
    expect(saved?.user.id).toBe(user.id);
    expect(saved?.requestedBySessionId).toBe(sessionId);
    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    const event = eventBus.publish.mock.calls[0]?.[0] as EmailChangeVerificationCreatedEvent;
    expect(event).toBeInstanceOf(EmailChangeVerificationCreatedEvent);
    expect(saved?.tokenHash).toBe(hashToken(event.token));
    expect(saved?.refusalTokenHash).toBe(hashToken(event.refusalToken));
    expect(event.refusalToken).not.toBe(event.token);
  });

  it('should say nothing about the new email while the identity is not confirmed', async () => {
    identityConfirmation.confirmOrFail.mockRejectedValueOnce(
      new BusinessRuleException('IDENTITY_NOT_CONFIRMED', 'The identity of the user is not confirmed'),
    );

    await expect(
      useCase.execute({ currentUser: toCurrentUser(user), newEmail: 'new@test.fr', googleCode: 'code' }),
    ).rejects.toMatchObject({ code: 'IDENTITY_NOT_CONFIRMED' });
    expect(identityConfirmation.confirmOrFail.mock.calls[0]).toMatchObject([user.id, { googleCode: 'code' }]);
    expect(userRepository.findByEmail).not.toHaveBeenCalled();
    expect(emailChangeVerificationRepository.save).not.toHaveBeenCalled();
  });
});
