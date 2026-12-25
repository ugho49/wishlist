import type { EventId, SecretSantaId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { SecretSanta } from '../model/secret-santa.model';

export interface SecretSantaRepository {
  newId(): SecretSantaId;
  findById(id: SecretSantaId): Promise<SecretSanta | undefined>;
  findByIdOrFail(id: SecretSantaId): Promise<SecretSanta>;
  /**
   * Makes the other transactions that lock this Secret Santa wait for the end of this one, and returns its state once
   * locked. Whatever changes a Secret Santa or its participants starts here, then checks that it still may.
   */
  lockByIdOrFail(id: SecretSantaId, tx: DrizzleTransaction): Promise<SecretSanta>;
  findByShareToken(shareToken: string): Promise<SecretSanta | undefined>;
  findForEvent(param: { eventId: EventId }): Promise<SecretSanta | undefined>;
  findByEventIds(eventIds: EventId[], tx?: DrizzleTransaction): Promise<SecretSanta[]>;
  /** For each of these events whose Secret Santa is started, the users taking part in its draw. */
  findStartedParticipantsByEventIds(eventIds: EventId[]): Promise<Map<EventId, UserId[]>>;
  findVisibleForUserPaginated(params: {
    userId: UserId;
    pagination: { take: number; skip: number };
  }): Promise<{ secretSantas: SecretSanta[]; totalCount: number }>;
  existsForEvent(eventId: EventId, tx?: DrizzleTransaction): Promise<boolean>;
  /**
   * Stores the Secret Santa with its participants, and deletes those it no longer has. It has to come from
   * {@link lockByIdOrFail}, unless it is new: someone who joined meanwhile would be lost.
   */
  save(secretSanta: SecretSanta, tx?: DrizzleTransaction): Promise<void>;
  delete(id: SecretSantaId, tx?: DrizzleTransaction): Promise<void>;
}
