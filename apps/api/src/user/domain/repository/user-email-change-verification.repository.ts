import type { UserEmailChangeVerificationId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { UserEmailChangeVerification } from '../model/user-email-change-verification.model';

export interface UserEmailChangeVerificationRepository {
  newId(): UserEmailChangeVerificationId;
  findByUserId(userId: UserId): Promise<UserEmailChangeVerification[]>;
  /** Locked until the end of the transaction, so that a change is either confirmed or refused. */
  lockByTokenHashAndEmail(
    tokenHash: string,
    email: string,
    tx: DrizzleTransaction,
  ): Promise<UserEmailChangeVerification | undefined>;
  /** Locked until the end of the transaction, so that a change is either confirmed or refused. */
  lockByRefusalTokenHash(
    refusalTokenHash: string,
    tx: DrizzleTransaction,
  ): Promise<UserEmailChangeVerification | undefined>;
  save(userEmailChangeVerification: UserEmailChangeVerification, tx?: DrizzleTransaction): Promise<void>;
}
