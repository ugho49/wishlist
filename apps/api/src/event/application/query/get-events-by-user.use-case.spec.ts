import type { EventRepository } from '../../domain/repository/event.repository';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { EventKind } from '../../domain/event-kind.enum';
import { Event } from '../../domain/model/event.model';
import { GetEventsByUserUseCase } from './get-events-by-user.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetEventsByUserUseCase', () => {
  const eventRepository = createMock<EventRepository>();

  let useCase: GetEventsByUserUseCase;
  let user: User;
  let event: Event;

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    event = new EventBuilder().withCreator(user).build();
    eventRepository.findByUserIdPaginated.mockResolvedValue({ events: [event], totalCount: 1 });

    useCase = new GetEventsByUserUseCase(eventRepository);
  });

  it('should return paginated events for the user', async () => {
    const result = await useCase.execute({
      userId: user.id,
      pageNumber: 2,
      pageSize: 10,
      ignorePastEvents: true,
      kind: EventKind.EVENT,
      criteria: 'anniv',
    });

    expect(result).toEqual({ events: [event], totalCount: 1 });
    expect(eventRepository.findByUserIdPaginated).toHaveBeenCalledWith({
      userId: user.id,
      pagination: { take: 10, skip: 10 },
      onlyFuture: true,
      kind: EventKind.EVENT,
      criteria: 'anniv',
    });
  });
});
