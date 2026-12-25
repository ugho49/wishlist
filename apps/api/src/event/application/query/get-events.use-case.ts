import type { EventKind } from '../../domain/event-kind.enum';
import type { Event } from '../../domain/model/event.model';
import type { EventRepository } from '../../domain/repository/event.repository';

import { Injectable } from '@znight/core';

export type GetEventsInput = {
  pageNumber: number;
  pageSize: number;
  kind: EventKind;
  criteria?: string;
};

export type GetEventsOutput = {
  events: Event[];
  totalCount: number;
};

@Injectable()
export class GetEventsUseCase {
  constructor(private readonly eventRepository: EventRepository) {}

  async execute(input: GetEventsInput): Promise<GetEventsOutput> {
    const { pageNumber, pageSize, kind, criteria } = input;
    const skip = (pageNumber - 1) * pageSize;

    const { totalCount, events } = await this.eventRepository.findAllPaginated({
      pagination: { take: pageSize, skip },
      kind,
      criteria,
    });

    return { events, totalCount };
  }
}
