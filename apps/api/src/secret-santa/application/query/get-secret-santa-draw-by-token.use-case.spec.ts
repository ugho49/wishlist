import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { Event } from '../../../event/domain/model/event.model';
import { SecretSanta } from '../../domain/model/secret-santa.model';
import { GetSecretSantaDrawByTokenUseCase } from './get-secret-santa-draw-by-token.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetSecretSantaDrawByTokenUseCase', () => {
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const eventRepository = createMock<EventRepository>();

  let useCase: GetSecretSantaDrawByTokenUseCase;
  let event: Event;
  let santa: SecretSanta;

  beforeEach(() => {
    mock.clearAllMocks();
    event = new EventBuilder()
      .withCreator(new UserBuilder().withEmail('organizer@test.fr').build())
      .withPendingAttendee('lea@test.fr')
      .asStandaloneSecretSanta()
      .build();
    santa = new SecretSantaBuilder()
      .withEventId(event.id)
      .withUsers(event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build()))
      .build()
      .startAndAssignDraw();

    secretSantaRepository.findByIdOrFail.mockResolvedValue(santa);
    eventRepository.findByIdOrFail.mockResolvedValue(event);
    secretSantaUserRepository.findByRevealToken.mockImplementation(async token =>
      santa.users.find(user => user.revealToken === token),
    );

    useCase = new GetSecretSantaDrawByTokenUseCase(secretSantaUserRepository, secretSantaRepository, eventRepository);
  });

  it('should reject an unknown token', async () => {
    await expect(useCase.execute({ token: 'nope' })).rejects.toThrow(NotFoundException);
  });

  it('should forget the token of a cancelled draw', () => {
    expect(santa.cancel().users.every(user => user.revealToken === undefined)).toBe(true);
  });

  it('should reject when the drawn person left the event', async () => {
    const [first] = santa.users;
    eventRepository.findByIdOrFail.mockResolvedValueOnce(
      new EventBuilder().withCreator(new UserBuilder().build()).build(),
    );

    await expect(useCase.execute({ token: first!.revealToken! })).rejects.toThrow(NotFoundException);
  });

  it('should tell the participant who they drew', async () => {
    const guest = event.attendees.find(a => a.pendingEmail)!;
    const organizer = event.attendees.find(a => a.isCreator())!;
    const participant = santa.users.find(user => user.attendeeId === guest.id)!;

    await expect(useCase.execute({ token: participant.revealToken! })).resolves.toMatchObject({
      title: event.title,
      participantName: 'lea@test.fr',
      drawnName: organizer.getFullNameOrPendingEmail(),
    });
  });
});
