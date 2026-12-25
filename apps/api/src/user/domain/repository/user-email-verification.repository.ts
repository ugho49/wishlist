import type { UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { UserEmailVerification } from '../model/user-email-verification.model';

export interface UserEmailVerificationRepository {
  findByUserId(userId: UserId): Promise<UserEmailVerification | undefined>;
  /** Replaces the previous code of the user. */
  save(verification: UserEmailVerification, tx?: DrizzleTransaction): Promise<void>;
  deleteByUserId(userId: UserId, tx?: DrizzleTransaction): Promise<void>;
}
