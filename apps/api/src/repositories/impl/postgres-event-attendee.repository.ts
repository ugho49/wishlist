import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type AttendeeId, type EventId, type UserId, uuid } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { and, eq, inArray, notInArray, or } from 'drizzle-orm';

import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { EventAttendee } from '../../event/domain/model/event-attendee.model';
import { type EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import { type User } from '../../user/domain/model/user.model';
import { organizedEventIds } from './organized-event-ids';
import { PostgresUserRepository } from './postgres-user.repository';

@Injectable()
export class PostgresEventAttendeeRepository implements EventAttendeeRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  newId(): AttendeeId {
    return uuid() as AttendeeId;
  }

  async findById(id: AttendeeId): Promise<EventAttendee | undefined> {
    const attendee = await this.db.query.eventAttendee.findFirst({
      where: eq(schema.eventAttendee.id, id),
      with: { user: true },
    });

    if (!attendee) return undefined;

    return PostgresEventAttendeeRepository.toModel(attendee);
  }

  async findByIdOrFail(id: AttendeeId): Promise<EventAttendee> {
    const attendee = await this.findById(id);
    if (!attendee) throw new NotFoundException('Attendee not found');
    return attendee;
  }

  async findByIds(ids: AttendeeId[]): Promise<EventAttendee[]> {
    if (ids.length === 0) return [];

    const attendees = await this.db.query.eventAttendee.findMany({
      where: inArray(schema.eventAttendee.id, ids),
      with: { user: true },
    });

    return attendees.map(attendee => PostgresEventAttendeeRepository.toModel(attendee));
  }

  async findByEventId(eventId: EventId): Promise<EventAttendee[]> {
    const attendees = await this.db.query.eventAttendee.findMany({
      where: eq(schema.eventAttendee.eventId, eventId),
      with: { user: true },
    });

    return attendees.map(PostgresEventAttendeeRepository.toModel);
  }

  async findByPendingEmail(email: string, tx?: DrizzleTransaction): Promise<EventAttendee[]> {
    const attendees = await (tx ?? this.db).query.eventAttendee.findMany({
      where: eq(schema.eventAttendee.tempUserEmail, email),
      with: { user: true },
    });

    return attendees.map(PostgresEventAttendeeRepository.toModel);
  }

  async findPendingEmailsVisibleTo(viewerId: UserId, attendeeIds: AttendeeId[]): Promise<Map<AttendeeId, string>> {
    if (attendeeIds.length === 0) return new Map();

    const attendees = await this.db
      .select({ id: schema.eventAttendee.id, email: schema.eventAttendee.tempUserEmail })
      .from(schema.eventAttendee)
      .where(
        and(
          inArray(schema.eventAttendee.id, attendeeIds),
          inArray(schema.eventAttendee.eventId, organizedEventIds(this.db, viewerId)),
        ),
      );

    return new Map(attendees.flatMap(({ id, email }) => (email ? [[id, email]] : [])));
  }

  async existByEventAndEmail(param: { eventId: EventId; email: string }): Promise<boolean> {
    const attendee = await this.db.query.eventAttendee.findFirst({
      columns: { id: true },
      where: and(
        eq(schema.eventAttendee.eventId, param.eventId),
        or(eq(schema.user.email, param.email), eq(schema.eventAttendee.tempUserEmail, param.email)),
      ),
    });

    return !!attendee;
  }

  async linkInvitationsTo(user: User, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;
    const attendedEvents = client
      .select({ eventId: schema.eventAttendee.eventId })
      .from(schema.eventAttendee)
      .where(eq(schema.eventAttendee.userId, user.id));

    await client
      .update(schema.eventAttendee)
      .set({ userId: user.id, tempUserEmail: null, tempUserName: null })
      .where(
        and(
          eq(schema.eventAttendee.tempUserEmail, user.email),
          notInArray(schema.eventAttendee.eventId, attendedEvents),
        ),
      );
  }

  async save(attendee: EventAttendee, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;

    await client
      .insert(schema.eventAttendee)
      .values({
        id: attendee.id,
        eventId: attendee.eventId,
        userId: attendee.user?.id ?? null,
        tempUserEmail: attendee.pendingEmail ?? null,
        tempUserName: attendee.pendingName ?? null,
        role: attendee.role,
        lastRemindedAt: attendee.lastRemindedAt ?? null,
        leftAt: attendee.leftAt ?? null,
      })
      .onConflictDoUpdate({
        target: schema.eventAttendee.id,
        set: {
          userId: attendee.user?.id ?? null,
          tempUserEmail: attendee.pendingEmail ?? null,
          tempUserName: attendee.pendingName ?? null,
          role: attendee.role,
          lastRemindedAt: attendee.lastRemindedAt ?? null,
          leftAt: attendee.leftAt ?? null,
        },
      });
  }

  async delete(id: AttendeeId, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;

    await client.delete(schema.eventAttendee).where(eq(schema.eventAttendee.id, id));
  }

  static toModel(
    attendee: typeof schema.eventAttendee.$inferSelect & { user: typeof schema.user.$inferSelect | null },
  ): EventAttendee {
    return new EventAttendee({
      id: attendee.id,
      eventId: attendee.eventId,
      user: attendee.user ? PostgresUserRepository.toModel(attendee.user) : undefined,
      pendingEmail: attendee.tempUserEmail ?? undefined,
      pendingName: attendee.tempUserName ?? undefined,
      role: attendee.role,
      lastRemindedAt: attendee.lastRemindedAt ?? undefined,
      leftAt: attendee.leftAt ?? undefined,
    });
  }
}
