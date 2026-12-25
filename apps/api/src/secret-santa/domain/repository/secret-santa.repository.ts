import type { EventId, SecretSantaId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { SecretSanta } from '../model/secret-santa.model';

export interface SecretSantaRepository {
  newId(): SecretSantaId;
  findById(id: SecretSantaId): Promise<SecretSanta | undefined>;
  findByIdOrFail(id: SecretSantaId): Promise<SecretSanta>;
  findByShareToken(shareToken: string): Promise<SecretSanta | undefined>;
  findForEvent(param: { eventId: EventId }): Promise<SecretSanta | undefined>;
  findByEventIds(eventIds: EventId[]): Promise<SecretSanta[]>;
  /** For each of these events whose Secret Santa is started, the users taking part in its draw. */
  findStartedParticipantsByEventIds(eventIds: EventId[]): Promise<Map<EventId, UserId[]>>;
  findVisibleForUserPaginated(params: {
    userId: UserId;
    pagination: { take: number; skip: number };
  }): Promise<{ secretSantas: SecretSanta[]; totalCount: number }>;
  existsForEvent(eventId: EventId): Promise<boolean>;
  save(secretSanta: SecretSanta, tx?: DrizzleTransaction): Promise<void>;
  delete(id: SecretSantaId, tx?: DrizzleTransaction): Promise<void>;
}
