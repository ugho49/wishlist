import type { EventId } from '@wishlist/common';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { SecretSantaUser } from '../../domain/model/secret-santa-user.model';
import { RevealSecretSantaDrawUseCase } from './reveal-secret-santa-draw.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RevealSecretSantaDrawUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: RevealSecretSantaDrawUseCase;
  let creator: User;
  let eventId: EventId;
  let participant: SecretSantaUser;

  beforeEach(() => {
    mock.clearAllMocks();

    creator = new UserBuilder().withEmail('creator@test.fr').build();
    const drawnUser = new UserBuilder().withEmail('drawn@test.fr').build();
    const event = new EventBuilder().withCreator(creator).withAttendee(drawnUser).build();
    eventId = event.id;
    const drawnSantaUser = new SecretSantaUserBuilder().withAttendeeId(event.attendees[1]!.id).build();
    participant = new SecretSantaUserBuilder()
      .withAttendeeId(event.attendees[0]!.id)
      .withDraw(drawnSantaUser.id)
      .build();

    secretSantaUserRepository.findParticipantForEvent.mockResolvedValue(participant);
    secretSantaRepository.lockByIdOrFail.mockResolvedValue(
      new SecretSantaBuilder().withUsers([participant]).started().build(),
    );
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new RevealSecretSantaDrawUseCase(secretSantaRepository, secretSantaUserRepository, transactionManager);
  });

  it('should reject when the current user has no secret santa draw', async () => {
    secretSantaUserRepository.findParticipantForEvent.mockResolvedValueOnce(undefined);

    await expect(useCase.execute({ currentUser: toCurrentUser(creator), eventId })).rejects.toThrow(NotFoundException);
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when the draw is not made, or was cancelled meanwhile', async () => {
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder().withUsers([participant.resetDraw()]).build(),
    );

    await expect(useCase.execute({ currentUser: toCurrentUser(creator), eventId })).rejects.toThrow(NotFoundException);
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
  });

  it('should persist the reveal of the current user draw', async () => {
    await useCase.execute({ currentUser: toCurrentUser(creator), eventId });

    expect(secretSantaUserRepository.findParticipantForEvent).toHaveBeenCalledWith({
      eventId,
      userId: creator.id,
    });
    expect(secretSantaRepository.save).toHaveBeenCalledTimes(1);
    const saved = secretSantaRepository.save.mock.calls[0]![0].users.find(user => user.id === participant.id);
    expect(saved?.id).toBe(participant.id);
    expect(saved?.hasRevealedDraw()).toBe(true);
    expect(saved?.drawUserId).toBe(participant.drawUserId);
  });

  it('should keep an already revealed draw unchanged', async () => {
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder().withUsers([participant.revealDraw()]).started().build(),
    );

    await useCase.execute({ currentUser: toCurrentUser(creator), eventId });

    expect(secretSantaRepository.save).not.toHaveBeenCalled();
  });
});
