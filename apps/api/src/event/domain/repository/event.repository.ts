import type { EventId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { EventKind } from '../event-kind.enum';
import type { Event } from '../model/event.model';

export interface EventRepository {
  newId(): EventId;
  findById(id: EventId, tx?: DrizzleTransaction): Promise<Event | undefined>;
  findByIds(ids: EventId[], tx?: DrizzleTransaction): Promise<Event[]>;
  /** Every event the user attends, past ones and standalone Secret Santas included. */
  findIdsByUserId(userId: UserId): Promise<EventId[]>;
  findByIdOrFail(id: EventId, tx?: DrizzleTransaction): Promise<Event>;
  /**
   * Makes the other transactions that lock this event, or change its attendees, wait for the end of this one, and
   * returns its state once locked.
   */
  lockByIdOrFail(id: EventId, tx: DrizzleTransaction): Promise<Event>;
  findByUserIdPaginated(params: {
    userId: UserId;
    pagination: { take: number; skip: number };
    onlyFuture: boolean;
    kind: EventKind;
    criteria?: string;
  }): Promise<{ events: Event[]; totalCount: number }>;
  findAllPaginated(params: {
    pagination: { take: number; skip: number };
    kind: EventKind;
    criteria?: string;
  }): Promise<{ events: Event[]; totalCount: number }>;
  countAdminStats(kind: EventKind): Promise<{ totalCount: number; upcomingCount: number; pastCount: number }>;
  countCreatedByMonth(params: { kind: EventKind; since: Date }): Promise<Array<{ month: string; count: number }>>;
  /** Stores a new event, with its first attendees. */
  create(event: Event, tx?: DrizzleTransaction): Promise<void>;
  /** Stores the event alone: its attendees go through their own repository, so that nobody invited meanwhile is lost. */
  save(event: Event, tx?: DrizzleTransaction): Promise<void>;
  delete(id: EventId, tx?: DrizzleTransaction): Promise<void>;
}
