import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type EventId, type UserId, uuid, type WishlistId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { and, count, desc, eq, exists, inArray, notInArray, or, type SQL, sql } from 'drizzle-orm';

import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { Wishlist } from '../../wishlist/domain/model/wishlist.model';
import { type WishlistRepository } from '../../wishlist/domain/repository/wishlist.repository';

@Injectable()
export class PostgresWishlistRepository implements WishlistRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  newId(): WishlistId {
    return uuid() as WishlistId;
  }

  async findById(wishlistId: WishlistId): Promise<Wishlist | undefined> {
    const result = await this.db.query.wishlist.findFirst({
      where: eq(schema.wishlist.id, wishlistId),
      with: { eventWishlists: true },
    });

    return result ? PostgresWishlistRepository.toModel(result) : undefined;
  }

  async findByIds(wishlistIds: WishlistId[], tx?: DrizzleTransaction): Promise<Wishlist[]> {
    const client = tx || this.db;
    const result = await client.query.wishlist.findMany({
      where: inArray(schema.wishlist.id, wishlistIds),
      with: { eventWishlists: true },
    });

    return result.map(PostgresWishlistRepository.toModel);
  }

  async findAccessibleByIds(params: { wishlistIds: WishlistId[]; userId: UserId }): Promise<Wishlist[]> {
    const result = await this.db.query.wishlist.findMany({
      where: and(inArray(schema.wishlist.id, params.wishlistIds), this.isAccessibleTo(params.userId)),
      with: { eventWishlists: true },
    });

    return result.map(PostgresWishlistRepository.toModel);
  }

  async findByIdOrFail(wishlistId: WishlistId): Promise<Wishlist> {
    const wishlist = await this.findById(wishlistId);
    if (!wishlist) throw new NotFoundException('Wishlist not found');
    return wishlist;
  }

  async lockByIds(wishlistIds: WishlistId[], tx: DrizzleTransaction): Promise<Wishlist[]> {
    if (wishlistIds.length === 0) return [];

    await tx
      .select({ id: schema.wishlist.id })
      .from(schema.wishlist)
      .where(inArray(schema.wishlist.id, wishlistIds))
      .orderBy(schema.wishlist.id)
      .for('update');

    return this.findByIds(wishlistIds, tx);
  }

  async lockByIdOrFail(wishlistId: WishlistId, tx: DrizzleTransaction): Promise<Wishlist> {
    const [wishlist] = await this.lockByIds([wishlistId], tx);
    if (!wishlist) throw new NotFoundException('Wishlist not found');
    return wishlist;
  }

  async findByPublicToken(token: string): Promise<Wishlist | undefined> {
    const result = await this.db.query.wishlist.findFirst({
      where: and(eq(schema.wishlist.publicToken, token), eq(schema.wishlist.isPublic, true)),
      with: { eventWishlists: true },
    });

    return result ? PostgresWishlistRepository.toModel(result) : undefined;
  }

  async findByEvent(eventId: EventId, tx?: DrizzleTransaction): Promise<Wishlist[]> {
    const client = tx || this.db;

    const result = await client.query.wishlist.findMany({
      where: wishlist =>
        exists(
          client
            .select()
            .from(schema.eventWishlist)
            .where(and(eq(schema.eventWishlist.eventId, eventId), eq(schema.eventWishlist.wishlistId, wishlist.id))),
        ),
      with: { eventWishlists: true },
    });

    return result.map(PostgresWishlistRepository.toModel);
  }

  async findByOwner(ownerId: UserId, tx?: DrizzleTransaction): Promise<Wishlist[]> {
    const result = await (tx ?? this.db).query.wishlist.findMany({
      where: eq(schema.wishlist.ownerId, ownerId),
      with: { eventWishlists: true },
    });

    return result.map(PostgresWishlistRepository.toModel);
  }

  async findFilledByEventIds(eventIds: EventId[], tx?: DrizzleTransaction): Promise<Wishlist[]> {
    if (eventIds.length === 0) return [];

    const client = tx ?? this.db;

    const result = await client.query.wishlist.findMany({
      where: wishlist =>
        and(
          exists(
            client
              .select()
              .from(schema.eventWishlist)
              .where(
                and(inArray(schema.eventWishlist.eventId, eventIds), eq(schema.eventWishlist.wishlistId, wishlist.id)),
              ),
          ),
          exists(
            client
              .select()
              .from(schema.item)
              .where(and(eq(schema.item.wishlistId, wishlist.id), eq(schema.item.isSuggested, false))),
          ),
        ),
      with: { eventWishlists: true },
    });

    return result.map(PostgresWishlistRepository.toModel);
  }

  async findByUserPaginated(params: {
    userId: UserId;
    pagination: { take: number; skip: number };
  }): Promise<{ wishlists: Wishlist[]; totalCount: number }> {
    // Get total count
    const totalCountResult = await this.db
      .select({ count: count() })
      .from(schema.wishlist)
      .where(or(eq(schema.wishlist.ownerId, params.userId), eq(schema.wishlist.coOwnerId, params.userId)));

    const totalCount = totalCountResult[0]?.count ?? 0;

    if (totalCount === 0) return { wishlists: [], totalCount };

    // Première requête : récupérer les IDs des wishlists dans le bon ordre
    const orderedWishlistIds = await this.db
      .select({ id: schema.wishlist.id })
      .from(schema.wishlist)
      .leftJoin(schema.eventWishlist, eq(schema.wishlist.id, schema.eventWishlist.wishlistId))
      .leftJoin(schema.event, eq(schema.eventWishlist.eventId, schema.event.id))
      .where(or(eq(schema.wishlist.ownerId, params.userId), eq(schema.wishlist.coOwnerId, params.userId)))
      .groupBy(schema.wishlist.id)
      .orderBy(desc(sql<string>`MAX(${schema.event.eventDate})`), desc(schema.wishlist.createdAt))
      .limit(params.pagination.take)
      .offset(params.pagination.skip);

    // Deuxième requête : récupérer toutes les données nécessaires pour toModel
    const validWishlists = await this.db.query.wishlist.findMany({
      where: inArray(
        schema.wishlist.id,
        orderedWishlistIds.map(row => row.id),
      ),
      with: { eventWishlists: true },
    });

    // Réordonner selon l'ordre de la première requête
    const wishlistsMap = new Map(validWishlists.map(w => [w.id, w]));
    const wishlists = orderedWishlistIds
      .map(row => wishlistsMap.get(row.id))
      .filter((wishlist): wishlist is NonNullable<typeof wishlist> => wishlist !== undefined)
      .map(PostgresWishlistRepository.toModel);

    return { wishlists, totalCount };
  }

  async save(wishlist: Wishlist, tx?: DrizzleTransaction): Promise<void> {
    const client = tx || this.db;

    await client.transaction(async (subTx: DrizzleTransaction) => {
      await subTx
        .insert(schema.wishlist)
        .values({
          id: wishlist.id,
          title: wishlist.title,
          description: wishlist.description,
          ownerId: wishlist.ownerId,
          coOwnerId: wishlist.coOwnerId,
          mode: wishlist.mode,
          logoUrl: wishlist.logoUrl,
          isPublic: wishlist.isPublic,
          publicToken: wishlist.publicToken,
          occasion: wishlist.occasion,
          occasionDate: wishlist.occasionDate,
          createdAt: wishlist.createdAt,
          updatedAt: wishlist.updatedAt,
        })
        .onConflictDoUpdate({
          target: schema.wishlist.id,
          set: {
            title: wishlist.title,
            description: wishlist.description ?? null,
            ownerId: wishlist.ownerId,
            coOwnerId: wishlist.coOwnerId ?? null,
            mode: wishlist.mode,
            logoUrl: wishlist.logoUrl ?? null,
            isPublic: wishlist.isPublic,
            publicToken: wishlist.publicToken ?? null,
            occasion: wishlist.occasion ?? null,
            occasionDate: wishlist.occasionDate ?? null,
            updatedAt: wishlist.updatedAt,
          },
        });

      // Only the links that changed: writing the others again would wait for the changes in progress on their events
      await subTx
        .delete(schema.eventWishlist)
        .where(
          and(
            eq(schema.eventWishlist.wishlistId, wishlist.id),
            notInArray(schema.eventWishlist.eventId, wishlist.eventIds),
          ),
        );

      if (wishlist.eventIds.length === 0) return;

      await subTx
        .insert(schema.eventWishlist)
        .values(wishlist.eventIds.map(eventId => ({ eventId, wishlistId: wishlist.id })))
        .onConflictDoNothing();
    });
  }

  async delete(wishlistId: WishlistId, tx?: DrizzleTransaction): Promise<void> {
    const client = tx || this.db;

    await client.delete(schema.wishlist).where(eq(schema.wishlist.id, wishlistId));
  }

  async hasAccess(params: { wishlistId: WishlistId; userId: UserId }): Promise<boolean> {
    const result = await this.db
      .select({ id: schema.wishlist.id })
      .from(schema.wishlist)
      .where(and(eq(schema.wishlist.id, params.wishlistId), this.isAccessibleTo(params.userId)))
      .limit(1);

    return result.length > 0;
  }

  /** The owner, the co-owner, and whoever attends an event the list is linked to. */
  private isAccessibleTo(userId: UserId): SQL | undefined {
    return or(
      eq(schema.wishlist.ownerId, userId),
      eq(schema.wishlist.coOwnerId, userId),
      exists(
        this.db
          .select()
          .from(schema.eventWishlist)
          .innerJoin(schema.eventAttendee, eq(schema.eventAttendee.eventId, schema.eventWishlist.eventId))
          .where(and(eq(schema.eventWishlist.wishlistId, schema.wishlist.id), eq(schema.eventAttendee.userId, userId))),
      ),
    );
  }

  static toModel(
    row: typeof schema.wishlist.$inferSelect & {
      eventWishlists: (typeof schema.eventWishlist.$inferSelect)[];
    },
  ): Wishlist {
    return new Wishlist({
      id: row.id,
      title: row.title,
      description: row.description ?? undefined,
      ownerId: row.ownerId,
      coOwnerId: row.coOwnerId ?? undefined,
      mode: row.mode,
      logoUrl: row.logoUrl ?? undefined,
      isPublic: row.isPublic,
      publicToken: row.publicToken ?? undefined,
      occasion: row.occasion ?? undefined,
      occasionDate: row.occasionDate ?? undefined,
      eventIds: row.eventWishlists.map(eventWishlist => eventWishlist.eventId),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
