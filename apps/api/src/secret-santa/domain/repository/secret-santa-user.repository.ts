import type { EventId, SecretSantaId, SecretSantaUserId, UserId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { SecretSantaUser } from '../model/secret-santa-user.model';

/** Reads the participants. They are written with their Secret Santa: see `SecretSantaRepository.save`. */
export interface SecretSantaUserRepository {
  newId(): SecretSantaUserId;
  findById(id: SecretSantaUserId): Promise<SecretSantaUser | undefined>;
  findByRevealToken(revealToken: string): Promise<SecretSantaUser | undefined>;
  findBySecretSantaId(secretSantaId: SecretSantaId): Promise<SecretSantaUser[]>;
  findParticipantForEvent(param: { eventId: EventId; userId: UserId }): Promise<SecretSantaUser | undefined>;
  findByUserId(userId: UserId): Promise<SecretSantaUser[]>;
  /** Makes the other transactions that lock this participant wait for the end of this one. */
  lock(id: SecretSantaUserId, tx: DrizzleTransaction): Promise<void>;
}
