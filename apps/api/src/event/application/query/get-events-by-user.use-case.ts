import type { EventKind } from '../../domain/event-kind.enum';
import type { Event } from '../../domain/model/event.model';
import type { EventRepository } from '../../domain/repository/event.repository';

import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';

type GetEventsByUserInput = {
  userId: UserId;
  pageNumber: number;
  pageSize: number;
  ignorePastEvents: boolean;
  kind: EventKind;
  criteria?: string;
};

type GetEventsByUserResult = {
  events: Event[];
  totalCount: number;
};

@Injectable()
export class GetEventsByUserUseCase {
  constructor(private readonly eventRepository: EventRepository) {}

  async execute(input: GetEventsByUserInput): Promise<GetEventsByUserResult> {
    const { userId, pageNumber, pageSize, ignorePastEvents, kind, criteria } = input;

    const skip = (pageNumber - 1) * pageSize;

    const { totalCount, events } = await this.eventRepository.findByUserIdPaginated({
      userId,
      pagination: { take: pageSize, skip },
      onlyFuture: ignorePastEvents,
      kind,
      criteria,
    });

    return { events, totalCount };
  }
}
