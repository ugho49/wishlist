import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { SetSecretSantaJoinLinkUseCase } from './set-secret-santa-join-link.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('SetSecretSantaJoinLinkUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const eventRepository = createMock<EventRepository>();
  const transactionManager = createMock<TransactionManager>();
  const organizer = new UserBuilder().withEmail('organizer@test.fr').build();
  const participant = new UserBuilder().withEmail('participant@test.fr').build();
  const event = new EventBuilder().withCreator(organizer).withAttendee(participant).asStandaloneSecretSanta().build();
  const useCase = new SetSecretSantaJoinLinkUseCase(secretSantaRepository, eventRepository, transactionManager);

  const santa = () => new SecretSantaBuilder().withEventId(event.id).withShareToken('sent-link');
  const setLink = (
    isOpen: boolean,
    params: { secretSanta?: ReturnType<typeof santa>; user?: typeof organizer } = {},
  ) => {
    const secretSanta = (params.secretSanta ?? santa()).build();
    secretSantaRepository.lockByIdOrFail.mockResolvedValue(secretSanta);
    return useCase.execute({
      currentUser: toCurrentUser(params.user ?? organizer),
      secretSantaId: secretSanta.id,
      isOpen,
    });
  };

  beforeEach(() => {
    mock.clearAllMocks();
    eventRepository.findByIdOrFail.mockResolvedValue(event);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));
  });

  it('should close the link', async () => {
    await setLink(false);

    expect(secretSantaRepository.save.mock.calls[0]![0].shareToken).toBeUndefined();
  });

  it('should open a new link', async () => {
    await setLink(true, { secretSanta: new SecretSantaBuilder().withEventId(event.id) });

    expect(secretSantaRepository.save.mock.calls[0]![0].shareToken).toMatch(/^[0-9a-z]{20}$/);
  });

  it('should keep a link that is already open', async () => {
    await setLink(true);

    expect(secretSantaRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a participant', async () => {
    await expect(setLink(false, { user: participant })).rejects.toThrow(ForbiddenException);
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
  });

  it('should reject the secret santa of an event, whose attendees are invited to the event', async () => {
    eventRepository.findByIdOrFail.mockResolvedValue(new EventBuilder().withCreator(organizer).build());

    await expect(setLink(true)).rejects.toThrow(ForbiddenException);
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
  });

  it('should reject once the draw is done', async () => {
    await expect(setLink(false, { secretSanta: santa().started() })).rejects.toMatchObject({
      code: 'SECRET_SANTA_ALREADY_STARTED',
    });
    expect(secretSantaRepository.save).not.toHaveBeenCalled();
  });
});
