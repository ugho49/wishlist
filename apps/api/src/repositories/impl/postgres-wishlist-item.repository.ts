import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type ItemId, type UserId, uuid, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  max,
  min,
  ne,
  notExists,
  or,
  sql,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DateTime } from 'luxon';

import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { WishlistItem } from '../../item/domain/model/wishlist-item.model';
import {
  type NewItemNotificationRow,
  type ReservedItem,
  type ReservedItemPeriod,
  type WishlistItemRepository,
} from '../../item/domain/repository/wishlist-item.repository';
import { NotificationType } from '../../notification/domain/notification-type.enum';
import { WishlistMode } from '../../wishlist/domain/wishlist-mode.enum';
import { notificationEnabled } from './notification-enabled.condition';

type ItemRowWithTakers = typeof schema.item.$inferSelect & {
  takers: (typeof schema.itemTaker.$inferSelect)[];
};

@Injectable()
export class PostgresWishlistItemRepository implements WishlistItemRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  newId(): ItemId {
    return uuid() as ItemId;
  }

  async findById(id: ItemId): Promise<WishlistItem | undefined> {
    const result = await this.db.query.item.findFirst({
      where: eq(schema.item.id, id),
      with: { takers: true },
    });

    return result ? PostgresWishlistItemRepository.toModel(result) : undefined;
  }

  async findByIds(ids: ItemId[]): Promise<WishlistItem[]> {
    if (ids.length === 0) return [];

    const result = await this.db.query.item.findMany({
      where: inArray(schema.item.id, ids),
      with: { takers: true },
    });

    return result.map(PostgresWishlistItemRepository.toModel);
  }

  async findByIdOrFail(id: ItemId): Promise<WishlistItem> {
    const result = await this.findById(id);
    if (!result) throw new NotFoundException('Item not found');
    return result;
  }

  async lockByIdOrFail(id: ItemId, tx: DrizzleTransaction): Promise<WishlistItem> {
    await tx.select({ id: schema.item.id }).from(schema.item).where(eq(schema.item.id, id)).for('update');

    const result = await tx.query.item.findFirst({ where: eq(schema.item.id, id), with: { takers: true } });
    if (!result) throw new NotFoundException('Item not found');

    return PostgresWishlistItemRepository.toModel(result);
  }

  async findByWishlist(wishlistId: WishlistId, tx?: DrizzleTransaction): Promise<WishlistItem[]> {
    const result = await (tx ?? this.db).query.item.findMany({
      where: eq(schema.item.wishlistId, wishlistId),
      with: { takers: true },
      orderBy: [desc(schema.item.createdAt), asc(schema.item.id)],
    });

    return result.map(PostgresWishlistItemRepository.toModel);
  }

  async findByWishlistIds(wishlistIds: WishlistId[], tx?: DrizzleTransaction): Promise<WishlistItem[]> {
    const result = await (tx ?? this.db).query.item.findMany({
      where: inArray(schema.item.wishlistId, wishlistIds),
      with: { takers: true },
      orderBy: [desc(schema.item.createdAt), asc(schema.item.id)],
    });

    return result.map(PostgresWishlistItemRepository.toModel);
  }

  async findReserversDuringDraw(wishlistIds: WishlistId[]): Promise<Map<WishlistId, UserId[]>> {
    const reservers = new Map<WishlistId, UserId[]>();
    if (wishlistIds.length === 0) return reservers;

    const rows = await this.db
      .selectDistinct({ wishlistId: schema.item.wishlistId, userId: schema.itemTaker.userId })
      .from(schema.itemTaker)
      .innerJoin(schema.item, eq(schema.item.id, schema.itemTaker.itemId))
      .where(and(inArray(schema.item.wishlistId, wishlistIds), eq(schema.itemTaker.madeDuringDraw, true)));

    for (const { wishlistId, userId } of rows) {
      reservers.set(wishlistId, [...(reservers.get(wishlistId) ?? []), userId]);
    }

    return reservers;
  }

  async countReservedByUser(
    params: { wishlistId: WishlistId; userId: UserId },
    tx?: DrizzleTransaction,
  ): Promise<number> {
    const [row] = await (tx ?? this.db)
      .select({ count: count() })
      .from(schema.itemTaker)
      .innerJoin(schema.item, eq(schema.item.id, schema.itemTaker.itemId))
      .where(and(eq(schema.item.wishlistId, params.wishlistId), eq(schema.itemTaker.userId, params.userId)));

    return row?.count ?? 0;
  }

  async findNewItemNotifications(since: Date): Promise<NewItemNotificationRow[]> {
    const owner = alias(schema.user, 'owner');
    const recipient = alias(schema.user, 'recipient');

    // Count items before joining events and attendees, otherwise each extra link multiplies nbNewItems.
    const newItems = this.db
      .select({
        wishlistId: schema.item.wishlistId,
        nbNewItems: count(schema.item.id).as('nb_new_items'),
      })
      .from(schema.item)
      .where(and(eq(schema.item.isSuggested, false), gt(schema.item.createdAt, since)))
      .groupBy(schema.item.wishlistId)
      .as('new_items');

    const rows = await this.db
      .select({
        wishlistId: schema.wishlist.id,
        wishlistTitle: schema.wishlist.title,
        ownerId: schema.wishlist.ownerId,
        ownerName: sql<string>`CONCAT(${owner.firstName}, ' ', ${owner.lastName})`,
        nbNewItems: newItems.nbNewItems,
        eventId: schema.event.id,
        eventTitle: schema.event.title,
        eventDate: schema.event.eventDate,
        recipientUserId: recipient.id,
        recipientEmail: recipient.email,
      })
      .from(newItems)
      .innerJoin(schema.wishlist, eq(schema.wishlist.id, newItems.wishlistId))
      .innerJoin(owner, eq(owner.id, schema.wishlist.ownerId))
      .innerJoin(schema.eventWishlist, eq(schema.eventWishlist.wishlistId, schema.wishlist.id))
      .innerJoin(schema.event, eq(schema.event.id, schema.eventWishlist.eventId))
      .innerJoin(
        schema.eventAttendee,
        and(eq(schema.eventAttendee.eventId, schema.event.id), isNotNull(schema.eventAttendee.userId)),
      )
      .innerJoin(recipient, eq(recipient.id, schema.eventAttendee.userId))
      .where(
        and(
          ne(recipient.id, schema.wishlist.ownerId),
          notificationEnabled(this.db, recipient.id, NotificationType.NEW_ITEMS),
        ),
      )
      .orderBy(asc(recipient.email), asc(schema.wishlist.title), asc(schema.event.title));

    return rows.map(row => ({
      wishlistId: row.wishlistId,
      wishlistTitle: row.wishlistTitle,
      ownerId: row.ownerId,
      ownerName: row.ownerName,
      nbNewItems: Number(row.nbNewItems),
      eventId: row.eventId,
      eventTitle: row.eventTitle,
      eventDate: row.eventDate,
      recipientUserId: row.recipientUserId,
      recipientEmail: row.recipientEmail,
    }));
  }

  async findImportableItems(params: { userId: UserId; wishlistId: WishlistId }): Promise<WishlistItem[]> {
    const { userId, wishlistId } = params;
    const twoMonthsAgo = DateTime.now().minus({ months: 2 }).toFormat('yyyy-MM-dd');

    // Find all wishlists of the user where all linked events are finished more than 2 months ago
    const eligibleWishlistsSubquery = this.db
      .select({
        wishlistId: schema.eventWishlist.wishlistId,
      })
      .from(schema.eventWishlist)
      .innerJoin(schema.wishlist, eq(schema.wishlist.id, schema.eventWishlist.wishlistId))
      .innerJoin(schema.event, eq(schema.event.id, schema.eventWishlist.eventId))
      .where(
        and(
          ne(schema.wishlist.id, wishlistId),
          eq(schema.wishlist.ownerId, userId),
          eq(schema.wishlist.mode, WishlistMode.SURPRISE),
        ),
      )
      .groupBy(schema.eventWishlist.wishlistId)
      .having(lt(max(schema.event.eventDate), twoMonthsAgo))
      .as('eligible_wishlists');

    // Find items that already exist in the target wishlist (with importSourceId)
    const alreadyImportedItemsSubquery = this.db
      .select({
        importSourceId: schema.item.importSourceId,
      })
      .from(schema.item)
      .where(and(eq(schema.item.wishlistId, wishlistId), sql`${schema.item.importSourceId} IS NOT NULL`))
      .as('already_imported_items');

    // Get all items from these wishlists that are not suggested, and not already imported. Whether an item was
    // reserved must not show: the owner could link a current list to an old event to find out.
    const result = await this.db
      .select({
        item: schema.item,
      })
      .from(schema.item)
      .innerJoin(eligibleWishlistsSubquery, eq(schema.item.wishlistId, eligibleWishlistsSubquery.wishlistId))
      .leftJoin(alreadyImportedItemsSubquery, eq(schema.item.id, alreadyImportedItemsSubquery.importSourceId))
      .where(and(eq(schema.item.isSuggested, false), isNull(alreadyImportedItemsSubquery.importSourceId)))
      .orderBy(schema.item.createdAt);

    return result.map(row => PostgresWishlistItemRepository.toModel({ ...row.item, takers: [] }));
  }

  async findReservedByUserPaginated(params: {
    userId: UserId;
    period: ReservedItemPeriod;
    pagination: { take: number; skip: number };
  }): Promise<{ items: ReservedItem[]; totalCount: number; purchasedCount: number }> {
    // The managers (owner and co-owner) of a shared list can reserve its gifts, so only their surprise lists are left out.
    const reservedByUser = and(
      eq(schema.itemTaker.userId, params.userId),
      or(
        eq(schema.wishlist.mode, WishlistMode.SHARED),
        and(
          ne(schema.wishlist.ownerId, params.userId),
          or(isNull(schema.wishlist.coOwnerId), ne(schema.wishlist.coOwnerId, params.userId)),
        ),
      ),
      this.reservedItemPeriodCondition(params.period),
    );

    const countResult = await this.db
      .select({ count: count(), purchasedCount: count(schema.itemTaker.purchasedAt) })
      .from(schema.itemTaker)
      .innerJoin(schema.item, eq(schema.item.id, schema.itemTaker.itemId))
      .innerJoin(schema.wishlist, eq(schema.wishlist.id, schema.item.wishlistId))
      .where(reservedByUser);

    const totalCount = countResult[0]?.count ?? 0;
    const purchasedCount = countResult[0]?.purchasedCount ?? 0;
    if (totalCount === 0) return { items: [], totalCount, purchasedCount };

    const orderedRows = await this.db
      .select({
        id: schema.item.id,
        takenAt: schema.itemTaker.takenAt,
        purchasedAt: schema.itemTaker.purchasedAt,
      })
      .from(schema.itemTaker)
      .innerJoin(schema.item, eq(schema.item.id, schema.itemTaker.itemId))
      .innerJoin(schema.wishlist, eq(schema.wishlist.id, schema.item.wishlistId))
      .where(reservedByUser)
      // Gifts still to buy come first, like the open tasks of a to-do list.
      .orderBy(sql`(${schema.itemTaker.purchasedAt} is not null)`, ...this.reservedItemOrderBy())
      .limit(params.pagination.take)
      .offset(params.pagination.skip);

    const details = await this.db.query.item.findMany({
      where: inArray(
        schema.item.id,
        orderedRows.map(row => row.id),
      ),
      with: {
        takers: { with: { user: true } },
        wishlist: {
          with: {
            owner: true,
            eventWishlists: {
              with: {
                event: {
                  with: { attendees: { columns: { id: true }, where: eq(schema.eventAttendee.userId, params.userId) } },
                },
              },
            },
          },
        },
      },
    });

    const detailsById = new Map(details.map(row => [row.id, row]));
    const items = orderedRows.flatMap(ordered => {
      const row = detailsById.get(ordered.id);
      if (!row?.wishlist?.owner) return [];

      const { wishlist } = row;
      const attendedEvents = wishlist.eventWishlists
        .map(link => link.event)
        .filter(event => event != null && event.attendees.length > 0);
      const isManager = wishlist.ownerId === params.userId || wishlist.coOwnerId === params.userId;
      const hasWishlistAccess = isManager || attendedEvents.length > 0;

      return [
        {
          id: row.id,
          name: row.name,
          description: row.description ?? undefined,
          url: row.url ?? undefined,
          score: row.score ?? undefined,
          pictureUrl: row.pictureUrl ?? undefined,
          takenAt: ordered.takenAt,
          purchasedAt: ordered.purchasedAt ?? undefined,
          wishlistId: wishlist.id,
          wishlistTitle: wishlist.title,
          hasWishlistAccess,
          wishlistPublicToken: wishlist.isPublic ? (wishlist.publicToken ?? undefined) : undefined,
          ownerFirstName: row.wishlist.owner.firstName,
          ownerLastName: hasWishlistAccess ? row.wishlist.owner.lastName : undefined,
          takers: row.takers
            .flatMap(taker => {
              if (!taker.user) return [];
              // A public list never says who else reserved.
              if (!hasWishlistAccess && taker.userId !== params.userId) return [];
              return [
                {
                  userId: taker.userId,
                  firstName: taker.user.firstName,
                  lastName: taker.user.lastName,
                  pictureUrl: taker.user.pictureUrl ?? undefined,
                  takenAt: taker.takenAt,
                  purchasedAt: taker.purchasedAt ?? undefined,
                },
              ];
            })
            .toSorted((left, right) => left.takenAt.getTime() - right.takenAt.getTime()),
          events: attendedEvents
            .map(event => ({
              id: event.id,
              title: event.title,
              eventDate: event.eventDate,
            }))
            .toSorted((left, right) => left.eventDate.localeCompare(right.eventDate)),
        },
      ];
    });

    return { items, totalCount, purchasedCount };
  }

  private reservedItemOrderBy() {
    const today = DateTime.now().toFormat('yyyy-MM-dd');
    const eventDates = (aggregate: 'upcoming' | 'latest') =>
      this.db
        .select({
          value: aggregate === 'upcoming' ? min(schema.event.eventDate) : max(schema.event.eventDate),
        })
        .from(schema.eventWishlist)
        .innerJoin(schema.event, eq(schema.event.id, schema.eventWishlist.eventId))
        .where(
          and(
            eq(schema.eventWishlist.wishlistId, schema.wishlist.id),
            aggregate === 'upcoming' ? gte(schema.event.eventDate, today) : undefined,
          ),
        );
    const upcomingEventDate = eventDates('upcoming');
    const latestEventDate = eventDates('latest');

    // Soonest upcoming event first. Gifts whose events are all past follow, most recent first.
    // Gifts with no event stay at the end. Reservation time is not a sort key.
    return [
      sql`(${upcomingEventDate} is null)`,
      sql`${upcomingEventDate} asc nulls last`,
      sql`${latestEventDate} desc nulls last`,
      asc(schema.item.id),
    ];
  }

  private reservedItemPeriodCondition(period: ReservedItemPeriod) {
    if (period === 'all') return;

    const today = DateTime.now().toFormat('yyyy-MM-dd');
    const linkedEvents = this.db
      .select({ id: schema.event.id })
      .from(schema.eventWishlist)
      .innerJoin(schema.event, eq(schema.event.id, schema.eventWishlist.eventId))
      .where(eq(schema.eventWishlist.wishlistId, schema.wishlist.id));
    const upcomingEvents = this.db
      .select({ id: schema.event.id })
      .from(schema.eventWishlist)
      .innerJoin(schema.event, eq(schema.event.id, schema.eventWishlist.eventId))
      .where(and(eq(schema.eventWishlist.wishlistId, schema.wishlist.id), gte(schema.event.eventDate, today)));

    // A gift stays reserved while its wishlist has no event, or at least one event still ahead.
    // It becomes past only once every linked event date is before today.
    if (period === 'past') return and(exists(linkedEvents), notExists(upcomingEvents));
    return or(notExists(linkedEvents), exists(upcomingEvents));
  }

  async save(item: WishlistItem, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;

    await client
      .insert(schema.item)
      .values({
        id: item.id,
        wishlistId: item.wishlistId,
        name: item.name,
        description: item.description,
        url: item.url,
        score: item.score,
        isSuggested: item.isSuggested,
        pictureUrl: item.imageUrl,
        importSourceId: item.importSourceId,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })
      .onConflictDoUpdate({
        target: schema.item.id,
        set: {
          name: item.name,
          description: item.description ?? null,
          importSourceId: item.importSourceId ?? null,
          url: item.url ?? null,
          pictureUrl: item.imageUrl ?? null,
          score: item.score ?? null,
          isSuggested: item.isSuggested,
          updatedAt: item.updatedAt,
        },
      });
  }

  async saveReservation(params: { item: WishlistItem; userId: UserId }, tx: DrizzleTransaction): Promise<void> {
    const { item, userId } = params;
    const reservation = item.takers.find(taker => taker.userId === userId);

    if (!reservation) {
      await tx
        .delete(schema.itemTaker)
        .where(and(eq(schema.itemTaker.itemId, item.id), eq(schema.itemTaker.userId, userId)));
      return;
    }

    const purchasedAt = reservation.purchasedAt ?? null;
    await tx
      .insert(schema.itemTaker)
      .values({
        itemId: item.id,
        userId,
        takenAt: reservation.takenAt,
        purchasedAt,
        madeDuringDraw: reservation.madeDuringDraw ?? false,
      })
      .onConflictDoUpdate({ target: [schema.itemTaker.itemId, schema.itemTaker.userId], set: { purchasedAt } });
  }

  async delete(id: ItemId, tx?: DrizzleTransaction): Promise<void> {
    const client = tx ?? this.db;
    await client.delete(schema.item).where(eq(schema.item.id, id));
  }

  static toModel(row: ItemRowWithTakers): WishlistItem {
    return new WishlistItem({
      id: row.id,
      importSourceId: row.importSourceId ?? undefined,
      wishlistId: row.wishlistId,
      name: row.name,
      description: row.description ?? undefined,
      url: row.url ?? undefined,
      score: row.score ?? undefined,
      isSuggested: row.isSuggested,
      imageUrl: row.pictureUrl ?? undefined,
      takers: row.takers.map(taker => ({
        userId: taker.userId,
        takenAt: taker.takenAt,
        purchasedAt: taker.purchasedAt ?? undefined,
        madeDuringDraw: taker.madeDuringDraw,
      })),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
