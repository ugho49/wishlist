import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { GetSecretSantasByEventIdsUseCase } from './get-secret-santas-by-event-ids.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetSecretSantasByEventIdsUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const eventRepository = createMock<EventRepository>();
  const viewer = new UserBuilder().withEmail('viewer@test.fr').build();
  const other = new UserBuilder().withEmail('other@test.fr').build();
  const currentUser = toCurrentUser(viewer);
  let useCase: GetSecretSantasByEventIdsUseCase;

  beforeEach(() => {
    mock.clearAllMocks();
    useCase = new GetSecretSantasByEventIdsUseCase(secretSantaRepository, eventRepository);
  });

  it('should map secret santas by event id, in full only for their organizer', async () => {
    const organized = new EventBuilder().withCreator(viewer).build();
    const joined = new EventBuilder().withCreator(other).withAttendee(viewer).build();
    const first = new SecretSantaBuilder().withEventId(organized.id).withShareToken('first').build();
    const second = new SecretSantaBuilder().withEventId(joined.id).withShareToken('second').started().build();
    secretSantaRepository.findByEventIds.mockResolvedValueOnce([first, second]);
    eventRepository.findByIds.mockResolvedValueOnce([organized, joined]);

    const result = await useCase.execute({ currentUser, eventIds: [organized.id, joined.id] });

    expect(result.get(organized.id)).toBe(first);
    expect(result.get(joined.id)).toMatchObject({ id: second.id, status: second.status, shareToken: undefined });
    expect(secretSantaRepository.findByEventIds).toHaveBeenCalledWith([organized.id, joined.id]);
  });

  it('should return an empty map when no secret santa exists', async () => {
    secretSantaRepository.findByEventIds.mockResolvedValueOnce([]);

    const result = await useCase.execute({ currentUser, eventIds: [] });

    expect(result.size).toBe(0);
    expect(eventRepository.findByIds).not.toHaveBeenCalled();
  });
});
