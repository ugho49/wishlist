import type { UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { User } from '../model/user.model';

export interface UserRepository {
  newId(): UserId;
  findById(id: UserId, tx?: DrizzleTransaction): Promise<User | undefined>;
  findByIds(userIds: UserId[]): Promise<User[]>;
  findByIdOrFail(id: UserId, tx?: DrizzleTransaction): Promise<User>;
  /** Makes the other transactions that lock this user wait for the end of this one. */
  lockById(id: UserId, tx: DrizzleTransaction): Promise<void>;
  findByEmail(email: string, tx?: DrizzleTransaction): Promise<User | undefined>;
  /** The accounts to link an invitation to: only those whose owner proved that the address is theirs. */
  findVerifiedByEmails(emails: string[], tx?: DrizzleTransaction): Promise<User[]>;
  /**
   * Enabled users of the user's circle (who attend an event with them) whose name contains the keyword, or whose
   * email does when the user may see it.
   */
  searchInCircle(params: { userId: UserId; keyword: string; limit: number }): Promise<User[]>;
  /** Among these users, the enabled ones of the user's circle. */
  findInCircle(params: { userId: UserId; ids: UserId[] }, tx?: DrizzleTransaction): Promise<User[]>;
  /** The emails that a user may see among these users: their own, and those of the people attending an event they organize. */
  findEmailsVisibleTo(viewerId: UserId, userIds: UserId[]): Promise<Map<UserId, string>>;
  findAllPaginated(params: {
    criteria?: string;
    pagination: { take: number; skip: number };
  }): Promise<{ users: User[]; totalCount: number }>;
  countAdminStats(): Promise<{ totalCount: number; enabledCount: number; adminCount: number }>;
  countCreatedByMonth(since: Date): Promise<Array<{ month: string; count: number }>>;
  findClosestFriends(userId: UserId, limit: number): Promise<User[]>;
  findEnabledWithBirthdayOn(params: { month: number; day: number; includeLeapDay: boolean }): Promise<User[]>;
  save(user: User, tx?: DrizzleTransaction): Promise<void>;
  delete(userId: UserId, tx?: DrizzleTransaction): Promise<void>;
}
