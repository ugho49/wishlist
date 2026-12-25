import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type UserId, uuid } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { and, asc, count, desc, eq, gte, inArray, isNotNull, like, ne, or, type SQL, sql } from 'drizzle-orm';

import { containsPattern } from '../../core/database/like-pattern';
import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { NotificationType } from '../../notification/domain/notification-type.enum';
import { User } from '../../user/domain/model/user.model';
import { type UserRepository } from '../../user/domain/repository/user.repository';
import { notificationEnabled } from './notification-enabled.condition';
import { organizedEventIds } from './organized-event-ids';

@Injectable()
export class PostgresUserRepository implements UserRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  newId(): UserId {
    return uuid() as UserId;
  }

  async findById(id: UserId, tx?: DrizzleTransaction): Promise<User | undefined> {
    const user = await (tx ?? this.db).query.user.findFirst({ where: eq(schema.user.id, id) });
    return user ? PostgresUserRepository.toModel(user) : undefined;
  }

  async findByIds(userIds: UserId[]): Promise<User[]> {
    const users = await this.db.query.user.findMany({ where: inArray(schema.user.id, userIds) });
    return users.map(user => PostgresUserRepository.toModel(user));
  }

  async findByIdOrFail(id: UserId, tx?: DrizzleTransaction): Promise<User> {
    const user = await this.findById(id, tx);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async lockById(id: UserId, tx: DrizzleTransaction): Promise<void> {
    // Rows that refer to the user can still be added meanwhile
    await tx.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.id, id)).for('no key update');
  }

  async findByEmail(email: string, tx?: DrizzleTransaction): Promise<User | undefined> {
    const user = await (tx ?? this.db).query.user.findFirst({ where: eq(schema.user.email, email) });
    return user ? PostgresUserRepository.toModel(user) : undefined;
  }

  async findVerifiedByEmails(emails: string[], tx?: DrizzleTransaction): Promise<User[]> {
    const users = await (tx ?? this.db).query.user.findMany({
      where: and(inArray(schema.user.email, emails), isNotNull(schema.user.emailVerifiedAt)),
    });
    return users.map(user => PostgresUserRepository.toModel(user));
  }

  async searchInCircle(params: { userId: UserId; keyword: string; limit: number }): Promise<User[]> {
    const { userId, keyword, limit } = params;
    const pattern = containsPattern(keyword.trim().toLowerCase().normalize('NFC'));

    const users = await this.db.query.user.findMany({
      where: and(
        ne(schema.user.id, userId),
        eq(schema.user.isEnabled, true),
        inArray(schema.user.id, this.circleUserIds(userId)),
        or(
          like(sql`lower(${schema.user.firstName})`, pattern),
          like(sql`lower(${schema.user.lastName})`, pattern),
          // Otherwise the search would spell out, letter by letter, an email that is not shown
          and(like(sql`lower(${schema.user.email})`, pattern), this.hasEmailVisibleTo(userId)),
        ),
      ),
      limit,
      orderBy: [asc(schema.user.firstName), asc(schema.user.lastName)],
    });

    return users.map(user => PostgresUserRepository.toModel(user));
  }

  async findInCircle(params: { userId: UserId; ids: UserId[] }, tx?: DrizzleTransaction): Promise<User[]> {
    if (params.ids.length === 0) return [];

    const users = await (tx ?? this.db).query.user.findMany({
      where: and(
        inArray(schema.user.id, params.ids),
        eq(schema.user.isEnabled, true),
        inArray(schema.user.id, this.circleUserIds(params.userId)),
      ),
    });

    return users.map(user => PostgresUserRepository.toModel(user));
  }

  async findEmailsVisibleTo(viewerId: UserId, userIds: UserId[]): Promise<Map<UserId, string>> {
    if (userIds.length === 0) return new Map();

    const users = await this.db.query.user.findMany({
      columns: { id: true, email: true },
      where: and(inArray(schema.user.id, userIds), this.hasEmailVisibleTo(viewerId)),
    });

    return new Map(users.map(({ id, email }) => [id, email]));
  }

  async findAllPaginated(params: {
    criteria?: string;
    pagination: { take: number; skip: number };
  }): Promise<{ users: User[]; totalCount: number }> {
    let whereCondition: SQL | undefined;

    if (params.criteria) {
      const pattern = containsPattern(params.criteria.trim().toLowerCase().normalize('NFC'));

      whereCondition = or(
        like(sql`lower(${schema.user.firstName})`, pattern),
        like(sql`lower(${schema.user.lastName})`, pattern),
        like(sql`lower(${schema.user.email})`, pattern),
      );
    }

    // Get total count
    const totalCountResult = await this.db.select({ count: count() }).from(schema.user).where(whereCondition);

    const totalCount = totalCountResult[0]?.count ?? 0;

    if (totalCount === 0) return { users: [], totalCount };

    const users = await this.db.query.user.findMany({
      where: whereCondition,
      limit: params.pagination.take,
      offset: params.pagination.skip,
      orderBy: [desc(schema.user.createdAt)],
    });

    return { users: users.map(user => PostgresUserRepository.toModel(user)), totalCount };
  }

  async countAdminStats(): Promise<{ totalCount: number; enabledCount: number; adminCount: number }> {
    const [stats] = await this.db
      .select({
        totalCount: sql<number>`cast(count(*) as int)`,
        enabledCount: sql<number>`cast(count(*) filter (where ${schema.user.isEnabled}) as int)`,
        adminCount: sql<number>`cast(count(*) filter (where 'ROLE_ADMIN' = any(${schema.user.authorities}) or 'ROLE_SUPERADMIN' = any(${schema.user.authorities})) as int)`,
      })
      .from(schema.user);

    return {
      totalCount: stats?.totalCount ?? 0,
      enabledCount: stats?.enabledCount ?? 0,
      adminCount: stats?.adminCount ?? 0,
    };
  }

  countCreatedByMonth(since: Date): Promise<Array<{ month: string; count: number }>> {
    const month = sql<string>`to_char(date_trunc('month', ${schema.user.createdAt}), 'YYYY-MM')`;
    return this.db
      .select({
        month,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(schema.user)
      .where(gte(schema.user.createdAt, since))
      .groupBy(month)
      .orderBy(month);
  }

  async save(user: User, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;

    await client
      .insert(schema.user)
      .values({
        id: user.id,
        email: user.email,
        emailVerifiedAt: user.emailVerifiedAt,
        firstName: user.firstName,
        lastName: user.lastName,
        birthday: user.birthday?.toISOString(),
        signupSource: user.signupSource,
        signupSourceDetail: user.signupSourceDetail,
        isEnabled: user.isEnabled,
        authorities: user.authorities,
        pictureUrl: user.pictureUrl,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .onConflictDoUpdate({
        target: [schema.user.id],
        set: {
          email: user.email,
          // Never taken back by a change of the profile that was read before the verification
          emailVerifiedAt: sql`coalesce(excluded.email_verified_at, ${schema.user.emailVerifiedAt})`,
          firstName: user.firstName,
          lastName: user.lastName,
          birthday: user.birthday?.toISOString() ?? null,
          signupSource: user.signupSource ?? null,
          signupSourceDetail: user.signupSourceDetail ?? null,
          isEnabled: user.isEnabled,
          authorities: user.authorities,
          pictureUrl: user.pictureUrl ?? null,
          updatedAt: user.updatedAt,
        },
      });
  }

  async delete(userId: UserId, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;
    await client.delete(schema.user).where(eq(schema.user.id, userId));
  }

  async findClosestFriends(userId: UserId, limit: number): Promise<User[]> {
    const result = await this.db
      .select({
        user: schema.user,
        commonEventsCount: count().as('common_events_count'),
      })
      .from(schema.user)
      .innerJoin(schema.eventAttendee, eq(schema.user.id, schema.eventAttendee.userId))
      .where(
        and(
          ne(schema.user.id, userId),
          eq(schema.user.isEnabled, true),
          inArray(schema.eventAttendee.eventId, this.eventIdsOf(userId)),
        ),
      )
      .groupBy(schema.user.id)
      .orderBy(desc(count()))
      .limit(limit);

    return result.map(row => PostgresUserRepository.toModel(row.user));
  }

  async findEnabledWithBirthdayOn(params: { month: number; day: number; includeLeapDay: boolean }): Promise<User[]> {
    const birthdayOnTarget = and(
      sql`extract(month from ${schema.user.birthday}) = ${params.month}`,
      sql`extract(day from ${schema.user.birthday}) = ${params.day}`,
    );
    const leapDay = params.includeLeapDay
      ? and(sql`extract(month from ${schema.user.birthday}) = 2`, sql`extract(day from ${schema.user.birthday}) = 29`)
      : undefined;

    const rows = await this.db
      .select({ user: schema.user })
      .from(schema.user)
      .where(
        and(
          isNotNull(schema.user.birthday),
          eq(schema.user.isEnabled, true),
          notificationEnabled(this.db, schema.user.id, NotificationType.BIRTHDAY_REMINDER),
          or(birthdayOnTarget, leapDay),
        ),
      );

    return rows.map(row => PostgresUserRepository.toModel(row.user));
  }

  /** Events the user attends. */
  private eventIdsOf(userId: UserId) {
    return this.db
      .select({ eventId: schema.eventAttendee.eventId })
      .from(schema.eventAttendee)
      .where(eq(schema.eventAttendee.userId, userId));
  }

  /**
   * The user's circle: the users who attend at least one event with them. Searching other users is
   * restricted to it, so the user base can never be listed.
   */
  private circleUserIds(userId: UserId) {
    return this.db
      .selectDistinct({ userId: schema.eventAttendee.userId })
      .from(schema.eventAttendee)
      .where(
        and(isNotNull(schema.eventAttendee.userId), inArray(schema.eventAttendee.eventId, this.eventIdsOf(userId))),
      );
  }

  /** Same rule as {@link PostgresEventAttendeeRepository.findPendingEmailsVisibleTo}, for the people with an account. */
  private hasEmailVisibleTo(viewerId: UserId) {
    const attendingOrganizedEvents = this.db
      .select({ userId: schema.eventAttendee.userId })
      .from(schema.eventAttendee)
      .where(
        and(
          isNotNull(schema.eventAttendee.userId),
          inArray(schema.eventAttendee.eventId, organizedEventIds(this.db, viewerId)),
        ),
      );

    return or(eq(schema.user.id, viewerId), inArray(schema.user.id, attendingOrganizedEvents));
  }

  static toModel(row: typeof schema.user.$inferSelect): User {
    return new User({
      id: row.id,
      email: row.email,
      emailVerifiedAt: row.emailVerifiedAt ?? undefined,
      firstName: row.firstName,
      lastName: row.lastName,
      birthday: row.birthday ? new Date(row.birthday) : undefined,
      signupSource: row.signupSource ?? undefined,
      signupSourceDetail: row.signupSourceDetail ?? undefined,
      isEnabled: row.isEnabled,
      authorities: row.authorities,
      pictureUrl: row.pictureUrl ?? undefined,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
