import type * as drizzleSchema from '../../../drizzle/schema';
import type { DrizzleDatabase } from '../../core/database/database.factory';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';

import { schema } from '@wishlist/api-drizzle';
import { type EventId, type SecretSantaId, type UserId, uuid } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { and, count, desc, eq, exists, inArray, isNotNull, notInArray, or, type SQL, sql } from 'drizzle-orm';

import { AttendeeRole } from '../../event/domain/attendee-role.enum';
import { EventKind } from '../../event/domain/event-kind.enum';
import { SecretSanta } from '../../secret-santa/domain/model/secret-santa.model';
import { type SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';
import { SecretSantaStatus } from '../../secret-santa/domain/secret-santa-status.enum';
import { PostgresSecretSantaUserRepository } from './postgres-secret-santa-user.repository';

@Injectable()
export class PostgresSecretSantaRepository implements SecretSantaRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  newId(): SecretSantaId {
    return uuid() as SecretSantaId;
  }

  async save(secretSanta: SecretSanta, tx?: DrizzleTransaction): Promise<void> {
    const client = tx || this.db;

    await client.transaction(async (subTx: DrizzleTransaction) => {
      await subTx
        .insert(schema.secretSanta)
        .values({
          id: secretSanta.id,
          eventId: secretSanta.eventId,
          description: secretSanta.description,
          budget: secretSanta.budget,
          status: secretSanta.status,
          shareToken: secretSanta.shareToken,
          createdAt: secretSanta.createdAt,
          updatedAt: secretSanta.updatedAt,
        })
        .onConflictDoUpdate({
          target: schema.secretSanta.id,
          set: {
            description: secretSanta.description ?? null,
            budget: secretSanta.budget ?? null,
            status: secretSanta.status,
            shareToken: secretSanta.shareToken ?? null,
            updatedAt: secretSanta.updatedAt,
          },
        });

      await this.saveUsers(secretSanta, subTx);
    });
  }

  private async saveUsers({ id, users }: SecretSanta, tx: DrizzleTransaction): Promise<void> {
    await tx.delete(schema.secretSantaUser).where(
      and(
        eq(schema.secretSantaUser.secretSantaId, id),
        notInArray(
          schema.secretSantaUser.id,
          users.map(user => user.id),
        ),
      ),
    );

    if (users.length === 0) return;

    await tx
      .insert(schema.secretSantaUser)
      .values(
        users.map(user => ({
          id: user.id,
          secretSantaId: id,
          attendeeId: user.attendeeId,
          drawUserId: user.drawUserId,
          drawRevealedAt: user.drawRevealedAt ?? null,
          revealToken: user.revealToken ?? null,
          exclusions: user.exclusions,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        })),
      )
      .onConflictDoUpdate({
        target: schema.secretSantaUser.id,
        set: {
          drawUserId: sql`excluded.draw_user_id`,
          drawRevealedAt: sql`excluded.draw_revealed_at`,
          revealToken: sql`excluded.reveal_token`,
          exclusions: sql`excluded.exclusions`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }

  async existsForEvent(eventId: EventId, tx?: DrizzleTransaction): Promise<boolean> {
    const result = await (tx ?? this.db).query.secretSanta.findFirst({
      columns: { id: true },
      where: eq(schema.secretSanta.eventId, eventId),
    });

    return !!result;
  }

  async lockByIdOrFail(id: SecretSantaId, tx: DrizzleTransaction): Promise<SecretSanta> {
    await tx
      .select({ id: schema.secretSanta.id })
      .from(schema.secretSanta)
      .where(eq(schema.secretSanta.id, id))
      .for('update');

    return this.findByIdOrFail(id, tx);
  }

  async findById(id: SecretSantaId, tx?: DrizzleTransaction): Promise<SecretSanta | undefined> {
    const secretSanta = await (tx ?? this.db).query.secretSanta.findFirst({
      where: eq(schema.secretSanta.id, id),
      with: { secretSantaUsers: true },
    });

    if (!secretSanta) return undefined;

    return PostgresSecretSantaRepository.toModel(secretSanta);
  }

  async findByIdOrFail(id: SecretSantaId, tx?: DrizzleTransaction): Promise<SecretSanta> {
    const secretSanta = await this.findById(id, tx);

    if (!secretSanta) {
      throw new NotFoundException(`Secret Santa with id ${id} not found`);
    }

    return secretSanta;
  }

  async findByShareToken(shareToken: string): Promise<SecretSanta | undefined> {
    const secretSanta = await this.db.query.secretSanta.findFirst({
      where: eq(schema.secretSanta.shareToken, shareToken),
      with: { secretSantaUsers: true },
    });

    return secretSanta ? PostgresSecretSantaRepository.toModel(secretSanta) : undefined;
  }

  async findForEvent(param: { eventId: EventId }): Promise<SecretSanta | undefined> {
    const secretSanta = await this.db.query.secretSanta.findFirst({
      where: eq(schema.secretSanta.eventId, param.eventId),
      with: { secretSantaUsers: true },
    });

    if (!secretSanta) return undefined;

    return PostgresSecretSantaRepository.toModel(secretSanta);
  }

  async findByEventIds(eventIds: EventId[], tx?: DrizzleTransaction): Promise<SecretSanta[]> {
    if (eventIds.length === 0) return [];

    const secretSantas = await (tx ?? this.db).query.secretSanta.findMany({
      where: inArray(schema.secretSanta.eventId, eventIds),
      with: { secretSantaUsers: true },
    });

    return secretSantas.map(secretSanta => PostgresSecretSantaRepository.toModel(secretSanta));
  }

  async findStartedParticipantsByEventIds(eventIds: EventId[]): Promise<Map<EventId, UserId[]>> {
    const participantsByEventId = new Map<EventId, UserId[]>();
    if (eventIds.length === 0) return participantsByEventId;

    const rows = await this.db
      .select({ eventId: schema.secretSanta.eventId, userId: schema.eventAttendee.userId })
      .from(schema.secretSanta)
      .innerJoin(schema.secretSantaUser, eq(schema.secretSantaUser.secretSantaId, schema.secretSanta.id))
      .innerJoin(schema.eventAttendee, eq(schema.eventAttendee.id, schema.secretSantaUser.attendeeId))
      .where(
        and(
          inArray(schema.secretSanta.eventId, eventIds),
          eq(schema.secretSanta.status, SecretSantaStatus.STARTED),
          isNotNull(schema.eventAttendee.userId),
        ),
      );

    for (const row of rows) {
      if (!row.userId) continue;
      const participants = participantsByEventId.get(row.eventId) ?? [];
      participants.push(row.userId);
      participantsByEventId.set(row.eventId, participants);
    }

    return participantsByEventId;
  }

  async findVisibleForUserPaginated(params: {
    userId: UserId;
    pagination: { take: number; skip: number };
  }): Promise<{ secretSantas: SecretSanta[]; totalCount: number }> {
    const visibleToUser = this.visibleToUserCondition(params.userId);

    const totalCountResult = await this.db.select({ count: count() }).from(schema.secretSanta).where(visibleToUser);

    const totalCount = totalCountResult[0]?.count ?? 0;

    if (totalCount === 0) return { secretSantas: [], totalCount };

    const orderedIds = await this.db
      .select({ id: schema.secretSanta.id })
      .from(schema.secretSanta)
      .innerJoin(schema.event, eq(schema.event.id, schema.secretSanta.eventId))
      .where(visibleToUser)
      .orderBy(desc(schema.event.eventDate), desc(schema.secretSanta.createdAt))
      .limit(params.pagination.take)
      .offset(params.pagination.skip);

    const rows = await this.db.query.secretSanta.findMany({
      where: inArray(
        schema.secretSanta.id,
        orderedIds.map(row => row.id),
      ),
      with: { secretSantaUsers: true },
    });

    const rowsById = new Map(rows.map(row => [row.id, row]));
    const secretSantas = orderedIds
      .map(row => rowsById.get(row.id))
      .filter((row): row is NonNullable<typeof row> => row !== undefined)
      .map(row => PostgresSecretSantaRepository.toModel(row));

    return { secretSantas, totalCount };
  }

  /**
   * A started Secret Santa is visible to its participants, a draft to its organizers. The participants of a
   * standalone draft see it too: they joined it on purpose, and it has no event page where they could find it.
   */
  private visibleToUserCondition(userId: UserId): SQL | undefined {
    const isStandalone = exists(
      this.db
        .select({ id: schema.event.id })
        .from(schema.event)
        .where(and(eq(schema.event.id, schema.secretSanta.eventId), eq(schema.event.kind, EventKind.SECRET_SANTA))),
    );

    const isParticipant = and(
      or(eq(schema.secretSanta.status, SecretSantaStatus.STARTED), isStandalone),
      exists(
        this.db
          .select({ id: schema.secretSantaUser.id })
          .from(schema.secretSantaUser)
          .innerJoin(schema.eventAttendee, eq(schema.eventAttendee.id, schema.secretSantaUser.attendeeId))
          .where(
            and(
              eq(schema.secretSantaUser.secretSantaId, schema.secretSanta.id),
              eq(schema.eventAttendee.userId, userId),
            ),
          ),
      ),
    );

    const isDraftOrganizer = and(
      eq(schema.secretSanta.status, SecretSantaStatus.CREATED),
      exists(
        this.db
          .select({ id: schema.eventAttendee.id })
          .from(schema.eventAttendee)
          .where(
            and(
              eq(schema.eventAttendee.eventId, schema.secretSanta.eventId),
              eq(schema.eventAttendee.userId, userId),
              inArray(schema.eventAttendee.role, [AttendeeRole.CREATOR, AttendeeRole.ADMIN]),
            ),
          ),
      ),
    );

    return or(isParticipant, isDraftOrganizer);
  }

  async delete(id: SecretSantaId, tx?: DrizzleTransaction): Promise<void> {
    const client = tx || this.db;

    await client.delete(schema.secretSanta).where(eq(schema.secretSanta.id, id));
  }

  static toModel(
    secretSanta: typeof drizzleSchema.secretSanta.$inferSelect & {
      secretSantaUsers: (typeof drizzleSchema.secretSantaUser.$inferSelect)[];
    },
  ): SecretSanta {
    return new SecretSanta({
      id: secretSanta.id,
      eventId: secretSanta.eventId,
      description: secretSanta.description || undefined,
      budget: secretSanta.budget || undefined,
      status: secretSanta.status,
      shareToken: secretSanta.shareToken ?? undefined,
      users: secretSanta.secretSantaUsers.map(user => PostgresSecretSantaUserRepository.toModel(user)),
      createdAt: secretSanta.createdAt,
      updatedAt: secretSanta.updatedAt,
    });
  }
}
