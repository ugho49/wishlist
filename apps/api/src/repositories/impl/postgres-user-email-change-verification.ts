import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type UserEmailChangeVerificationId, type UserId, uuid } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { and, eq, gt, type SQL } from 'drizzle-orm';

import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { UserEmailChangeVerification } from '../../user/domain/model/user-email-change-verification.model';
import { type UserEmailChangeVerificationRepository } from '../../user/domain/repository/user-email-change-verification.repository';
import { PostgresUserRepository } from './postgres-user.repository';

@Injectable()
export class PostgresUserEmailChangeVerificationRepository implements UserEmailChangeVerificationRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  newId(): UserEmailChangeVerificationId {
    return uuid() as UserEmailChangeVerificationId;
  }

  async findByUserId(userId: UserId): Promise<UserEmailChangeVerification[]> {
    const verifications = await this.db.query.userEmailChangeVerification.findMany({
      where: eq(schema.userEmailChangeVerification.userId, userId),
      with: { user: true },
    });

    return verifications.map(PostgresUserEmailChangeVerificationRepository.toModel);
  }

  lockByTokenHashAndEmail(tokenHash: string, email: string, tx: DrizzleTransaction) {
    return this.lockOne(
      and(
        eq(schema.userEmailChangeVerification.tokenHash, tokenHash),
        eq(schema.userEmailChangeVerification.newEmail, email),
      ),
      tx,
    );
  }

  lockByRefusalTokenHash(refusalTokenHash: string, tx: DrizzleTransaction) {
    return this.lockOne(eq(schema.userEmailChangeVerification.refusalTokenHash, refusalTokenHash), tx);
  }

  private async lockOne(
    where: SQL | undefined,
    tx: DrizzleTransaction,
  ): Promise<UserEmailChangeVerification | undefined> {
    const [locked] = await tx
      .select({ id: schema.userEmailChangeVerification.id })
      .from(schema.userEmailChangeVerification)
      .where(where)
      .for('update');
    if (!locked) return undefined;

    const verification = await tx.query.userEmailChangeVerification.findFirst({
      where: eq(schema.userEmailChangeVerification.id, locked.id),
      with: { user: true },
    });

    return verification ? PostgresUserEmailChangeVerificationRepository.toModel(verification) : undefined;
  }

  async invalidateByUserId(userId: UserId, tx?: DrizzleTransaction): Promise<void> {
    const now = new Date();
    await (tx ?? this.db)
      .update(schema.userEmailChangeVerification)
      .set({ expiredAt: now, updatedAt: now })
      .where(
        and(
          eq(schema.userEmailChangeVerification.userId, userId),
          gt(schema.userEmailChangeVerification.expiredAt, now),
        ),
      );
  }

  async save(verification: UserEmailChangeVerification, tx?: DrizzleTransaction): Promise<void> {
    const client = tx || this.db;

    await client
      .insert(schema.userEmailChangeVerification)
      .values({
        id: verification.id,
        userId: verification.user.id,
        newEmail: verification.newEmail,
        tokenHash: verification.tokenHash,
        refusalTokenHash: verification.refusalTokenHash,
        requestedBySessionId: verification.requestedBySessionId,
        expiredAt: verification.expiredAt,
        createdAt: verification.createdAt,
        updatedAt: verification.updatedAt,
      })
      .onConflictDoUpdate({
        target: schema.userEmailChangeVerification.id,
        set: {
          newEmail: verification.newEmail,
          tokenHash: verification.tokenHash,
          expiredAt: verification.expiredAt,
          updatedAt: verification.updatedAt,
        },
      });
  }

  static toModel(
    row: typeof schema.userEmailChangeVerification.$inferSelect & { user: typeof schema.user.$inferSelect },
  ): UserEmailChangeVerification {
    return new UserEmailChangeVerification({
      id: row.id,
      user: PostgresUserRepository.toModel(row.user),
      newEmail: row.newEmail,
      tokenHash: row.tokenHash,
      refusalTokenHash: row.refusalTokenHash ?? undefined,
      requestedBySessionId: row.requestedBySessionId ?? undefined,
      expiredAt: row.expiredAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
