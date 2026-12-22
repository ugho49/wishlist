import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { Event } from '../../../event/domain/model/event.model';
import { User } from '../../../user/domain/model/user.model';
import { GetSecretSantaInvitationUseCase } from './get-secret-santa-invitation.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetSecretSantaInvitationUseCase', () => {
  const eventRepository = createMock<EventRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();

  let useCase: GetSecretSantaInvitationUseCase;
  let organizer: User;
  let event: Event;

  beforeEach(() => {
    mock.clearAllMocks();
    organizer = new UserBuilder().withEmail('organizer@test.fr').build();
    event = new EventBuilder().withTitle('Noël').withCreator(organizer).asStandaloneSecretSanta().build();
    const santa = new SecretSantaBuilder()
      .withEventId(event.id)
      .withBudget(20)
      .withUsers(event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build()));

    eventRepository.findByShareToken.mockResolvedValue(event);
    secretSantaRepository.findForEvent.mockResolvedValue(santa.build());

    useCase = new GetSecretSantaInvitationUseCase(eventRepository, secretSantaRepository);
  });

  it('should reject an unknown token', async () => {
    eventRepository.findByShareToken.mockResolvedValueOnce(undefined);

    await expect(useCase.execute({ token: 'nope' })).rejects.toThrow(NotFoundException);
  });

  it('should reject the token of a regular event', async () => {
    eventRepository.findByShareToken.mockResolvedValueOnce(new EventBuilder().withCreator(organizer).build());

    await expect(useCase.execute({ token: 'token' })).rejects.toThrow(NotFoundException);
  });

  it('should describe the secret santa without naming its participants', async () => {
    await expect(useCase.execute({ token: 'token' })).resolves.toEqual({
      title: 'Noël',
      description: undefined,
      budget: 20,
      eventDate: event.eventDate,
      organizerFirstName: organizer.firstName,
      participantsCount: 1,
      canJoin: true,
    });
  });

  it('should be closed once the draw is done', async () => {
    secretSantaRepository.findForEvent.mockResolvedValueOnce(
      new SecretSantaBuilder().withEventId(event.id).started().build(),
    );

    await expect(useCase.execute({ token: 'token' })).resolves.toMatchObject({ canJoin: false });
  });

  it('should be closed once the date has passed', async () => {
    eventRepository.findByShareToken.mockResolvedValueOnce(
      new EventBuilder().withCreator(organizer).asStandaloneSecretSanta().finished().build(),
    );

    await expect(useCase.execute({ token: 'token' })).resolves.toMatchObject({ canJoin: false });
  });
});
