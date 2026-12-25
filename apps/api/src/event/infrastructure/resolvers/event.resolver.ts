import { type EventId, type UserId } from '@wishlist/common';
import { Args, Loader, Query, Resolver } from '@znight/graphql';
import { NotFoundException } from '@znight/http';

import { Authenticated } from '../../../auth/infrastructure/decorators/public.metadata';
import { CurrentUserId } from '../../../auth/infrastructure/decorators/user.decorator';
import { isId } from '../../../core/graphql/id.schema';
import { toGqlPagination } from '../../../core/graphql/pagination';
import { type GetEventByIdResult, type GetMyEventsResult } from '../../../gql/generated-types';
import { GetEventsByUserUseCase } from '../../application/query/get-events-by-user.use-case';
import { EventsById } from '../event.dataloader';
import { eventMapper } from '../event.mapper';
import { type EventFilters, EventPaginationFiltersSchema, toDomainEventKind } from '../event.schema';

@Resolver()
@Authenticated()
export class EventResolver {
  constructor(private readonly getEventsByUserUseCase: GetEventsByUserUseCase) {}

  @Query()
  async event(@Args('id') id: EventId, @Loader() eventsLoader: Loader<EventsById>): Promise<GetEventByIdResult> {
    const event = isId(id) ? await eventsLoader.load(id) : undefined;
    if (!event) {
      throw new NotFoundException(`Event with id ${id} not found`);
    }
    return event;
  }

  @Query()
  async events(
    @Args('filters', EventPaginationFiltersSchema) filters: EventFilters,
    @CurrentUserId() currentUserId: UserId,
  ): Promise<GetMyEventsResult> {
    const { events, totalCount } = await this.getEventsByUserUseCase.execute({
      userId: currentUserId,
      pageNumber: filters.page,
      pageSize: filters.limit,
      ignorePastEvents: filters.onlyFuture,
      kind: toDomainEventKind(filters.kind),
    });

    return {
      __typename: 'GetEventsPagedResponse',
      data: events.map(eventMapper.toGqlEvent),
      pagination: toGqlPagination(filters, totalCount),
    };
  }
}
