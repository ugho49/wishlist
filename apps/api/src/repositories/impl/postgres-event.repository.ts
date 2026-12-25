import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type EventId, type UserId, uuid } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { and, count, desc, eq, gte, ilike, inArray, type SelectedFields, sql } from 'drizzle-orm';
import { DateTime } from 'luxon';

import { containsPattern } from '../../core/database/like-pattern';
import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { type EventKind } from '../../event/domain/event-kind.enum';
import { Event } from '../../event/domain/model/event.model';
import { type EventRepository } from '../../event/domain/repository/event.repository';
import { type EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import { PostgresEventAttendeeRepository } from './postgres-event-attendee.repository';

const titleMatches = (criteria?: string) => {
  if (!criteria) return;
  return ilike(schema.event.title, containsPattern(criteria.trim().normalize('NFC')));
};

type RowType = typeof schema.event.$inferSelect & {
  attendees: (typeof schema.eventAttendee.$inferSelect & { user: typeof schema.user.$inferSelect | null })[];
  eventWishlists: (typeof schema.eventWishlist.$inferSelect)[];
};

@Injectable()
export class PostgresEventRepository implements EventRepository {
  constructor(
    private readonly db: DrizzleDatabase,
    private readonly attendeeRepository: EventAttendeeRepository,
  ) {}

  newId(): EventId {
    return uuid() as EventId;
  }

  async findById(id: EventId, tx?: DrizzleTransaction): Promise<Event | undefined> {
    const result = await (tx ?? this.db).query.event.findFirst({
      where: eq(schema.event.id, id),
      with: { attendees: { with: { user: true } }, eventWishlists: true },
    });

    if (!result) return undefined;

    return PostgresEventRepository.toModel(result);
  }

  async findByIds(ids: EventId[]): Promise<Event[]> {
    const result = await this.db.query.event.findMany({
      where: inArray(schema.event.id, ids),
      with: { attendees: { with: { user: true } }, eventWishlists: true },
    });

    return result.map(PostgresEventRepository.toModel);
  }

  async findIdsByUserId(userId: UserId): Promise<EventId[]> {
    const rows = await this.db
      .select({ eventId: schema.eventAttendee.eventId })
      .from(schema.eventAttendee)
      .where(eq(schema.eventAttendee.userId, userId));

    return rows.map(row => row.eventId);
  }

  async findByIdOrFail(id: EventId, tx?: DrizzleTransaction): Promise<Event> {
    const event = await this.findById(id, tx);
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  async lockByIdOrFail(id: EventId, tx: DrizzleTransaction): Promise<Event> {
    await tx.select({ id: schema.event.id }).from(schema.event).where(eq(schema.event.id, id)).for('update');

    return this.findByIdOrFail(id, tx);
  }

  async findAllPaginated(params: {
    pagination: { take: number; skip: number };
    criteria?: string;
  }): Promise<{ events: Event[]; totalCount: number }> {
    const titleCondition = titleMatches(params.criteria);
    const totalCountResult = await this.db.select({ count: count() }).from(schema.event).where(titleCondition);

    const totalCount = totalCountResult[0]?.count ?? 0;

    if (totalCount === 0) return { events: [], totalCount };

    const result = await this.db.query.event.findMany({
      where: titleCondition,
      with: { attendees: { with: { user: true } }, eventWishlists: true },
      orderBy: desc(schema.event.createdAt),
      limit: params.pagination.take,
      offset: params.pagination.skip,
    });

    const events = result.map(PostgresEventRepository.toModel);

    return { events, totalCount };
  }

  async countAdminStats(): Promise<{ totalCount: number; upcomingCount: number; pastCount: number }> {
    const today = DateTime.now().toISODate() ?? '';
    const [stats] = await this.db
      .select({
        totalCount: sql<number>`cast(count(*) as int)`,
        upcomingCount: sql<number>`cast(count(*) filter (where ${schema.event.eventDate} >= ${today}) as int)`,
        pastCount: sql<number>`cast(count(*) filter (where ${schema.event.eventDate} < ${today}) as int)`,
      })
      .from(schema.event);

    return {
      totalCount: stats?.totalCount ?? 0,
      upcomingCount: stats?.upcomingCount ?? 0,
      pastCount: stats?.pastCount ?? 0,
    };
  }

  countCreatedByMonth(since: Date): Promise<Array<{ month: string; count: number }>> {
    const month = sql<string>`to_char(date_trunc('month', ${schema.event.createdAt}), 'YYYY-MM')`;
    return this.db
      .select({
        month,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(schema.event)
      .where(gte(schema.event.createdAt, since))
      .groupBy(month)
      .orderBy(month);
  }

  async findByUserIdPaginated(params: {
    userId: UserId;
    pagination: { take: number; skip: number };
    onlyFuture: boolean;
    kind?: EventKind;
    criteria?: string;
  }): Promise<{ events: Event[]; totalCount: number }> {
    // biome-ignore lint/suspicious/noExplicitAny: type is too complex
    const baseQuery = (selectFields: SelectedFields<any, typeof schema.event>) =>
      this.db
        .select(selectFields)
        .from(schema.event)
        .innerJoin(schema.eventAttendee, eq(schema.event.id, schema.eventAttendee.eventId))
        .where(
          and(
            eq(schema.eventAttendee.userId, params.userId),
            ...(params.onlyFuture ? [gte(schema.event.eventDate, DateTime.now().toISODate())] : []),
            ...(params.kind ? [eq(schema.event.kind, params.kind)] : []),
            titleMatches(params.criteria),
          ),
        );

    const totalCountResult = (await baseQuery({ count: count() })) as Array<{ count: number }>;
    const totalCount = totalCountResult[0]?.count ?? 0;

    if (totalCount === 0) return { events: [], totalCount };

    // Get ordered event IDs
    const orderedEventIds = (await baseQuery({ id: schema.event.id })
      .orderBy(desc(schema.event.eventDate), desc(schema.event.createdAt))
      .limit(params.pagination.take)
      .offset(params.pagination.skip)) as Array<{ id: EventId }>;

    // Get full event data with attendees
    const validEvents = await this.db.query.event.findMany({
      where: inArray(
        schema.event.id,
        orderedEventIds.map(row => row.id),
      ),
      with: { attendees: { with: { user: true } }, eventWishlists: true },
    });

    // Maintain order
    const eventsMap = new Map(validEvents.map(e => [e.id, e]));
    const events = orderedEventIds
      .map(row => eventsMap.get(row.id))
      .filter((event): event is NonNullable<RowType> => event !== undefined)
      .map(PostgresEventRepository.toModel);

    return { events, totalCount };
  }

  async save(event: Event, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;

    await client.transaction(async subTx => {
      await subTx
        .insert(schema.event)
        .values({
          id: event.id,
          title: event.title,
          description: event.description,
          icon: event.icon,
          eventDate: event.eventDate.toISOString().split('T')[0] as string, // Convert to YYYY-MM-DD format
          kind: event.kind,
          createdAt: event.createdAt,
          updatedAt: event.updatedAt,
        })
        .onConflictDoUpdate({
          target: schema.event.id,
          set: {
            title: event.title,
            description: event.description ?? null,
            icon: event.icon ?? null,
            eventDate: event.eventDate.toISOString().split('T')[0] as string, // Convert to YYYY-MM-DD format
            updatedAt: event.updatedAt,
          },
        });

      // Get existing attendees
      const existingAttendees = await subTx.query.eventAttendee.findMany({
        where: eq(schema.eventAttendee.eventId, event.id),
      });

      // Delete attendees that are not in the new list
      const attendeeIdsToDelete = existingAttendees
        .filter(attendee => !event.attendees.some(a => a.id === attendee.id))
        .map(a => a.id);

      await subTx.delete(schema.eventAttendee).where(inArray(schema.eventAttendee.id, attendeeIdsToDelete));

      // Save others
      for (const attendee of event.attendees) {
        await this.attendeeRepository.save(attendee, subTx);
      }
    });
  }

  async delete(id: EventId, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;

    await client.delete(schema.event).where(eq(schema.event.id, id));
  }

  static toModel(row: RowType): Event {
    return new Event({
      id: row.id,
      title: row.title,
      description: row.description ?? undefined,
      icon: row.icon ?? undefined,
      eventDate: new Date(row.eventDate),
      kind: row.kind,
      attendees: row.attendees.map(attendee => PostgresEventAttendeeRepository.toModel(attendee)),
      wishlistIds: row.eventWishlists.map(eventWishlist => eventWishlist.wishlistId),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
