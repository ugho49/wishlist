import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { GetMySecretSantasUseCase } from './get-my-secret-santas.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetMySecretSantasUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const eventRepository = createMock<EventRepository>();
  const user = new UserBuilder().withEmail('jean@test.fr').build();
  const other = new UserBuilder().withEmail('other@test.fr').build();

  beforeEach(() => mock.clearAllMocks());

  it('should return a page of secret santas, in full only for their organizer', async () => {
    const organized = new EventBuilder().withCreator(user).build();
    const joined = new EventBuilder().withCreator(other).withAttendee(user).build();
    const mine = new SecretSantaBuilder().withEventId(organized.id).withShareToken('mine').build();
    const theirs = new SecretSantaBuilder().withEventId(joined.id).withShareToken('theirs').build();
    secretSantaRepository.findVisibleForUserPaginated.mockResolvedValue({
      secretSantas: [mine, theirs],
      totalCount: 12,
    });
    eventRepository.findByIds.mockResolvedValue([joined, organized]);

    const result = await new GetMySecretSantasUseCase(secretSantaRepository, eventRepository).execute({
      currentUser: toCurrentUser(user),
      pageNumber: 2,
      pageSize: 10,
    });

    expect(result.totalCount).toBe(12);
    expect(result.secretSantas.map(({ id, shareToken }) => ({ id, shareToken }))).toEqual([
      { id: mine.id, shareToken: 'mine' },
      { id: theirs.id, shareToken: undefined },
    ]);
    expect(secretSantaRepository.findVisibleForUserPaginated).toHaveBeenCalledWith({
      userId: user.id,
      pagination: { take: 10, skip: 10 },
    });
  });
});
