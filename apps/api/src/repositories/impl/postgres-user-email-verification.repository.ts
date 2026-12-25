import type { DrizzleDatabase } from '../../core/database/database.factory';

import { schema } from '@wishlist/api-drizzle';
import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { eq } from 'drizzle-orm';

import { type DrizzleTransaction } from '../../core/database/transaction-manager';
import { UserEmailVerification } from '../../user/domain/model/user-email-verification.model';
import { type UserEmailVerificationRepository } from '../../user/domain/repository/user-email-verification.repository';

@Injectable()
export class PostgresUserEmailVerificationRepository implements UserEmailVerificationRepository {
  constructor(private readonly db: DrizzleDatabase) {}

  async findByUserId(userId: UserId): Promise<UserEmailVerification | undefined> {
    const row = await this.db.query.userEmailVerification.findFirst({
      where: eq(schema.userEmailVerification.userId, userId),
    });

    return row ? new UserEmailVerification(row) : undefined;
  }

  async save(verification: UserEmailVerification, tx?: DrizzleTransaction): Promise<void> {
    const { userId, codeHash, expiredAt } = verification;

    await (tx ?? this.db)
      .insert(schema.userEmailVerification)
      .values({ userId, codeHash, expiredAt })
      .onConflictDoUpdate({
        target: schema.userEmailVerification.userId,
        set: { codeHash, expiredAt, updatedAt: new Date() },
      });
  }

  async deleteByUserId(userId: UserId, tx?: DrizzleTransaction): Promise<void> {
    await (tx ?? this.db).delete(schema.userEmailVerification).where(eq(schema.userEmailVerification.userId, userId));
  }
}
