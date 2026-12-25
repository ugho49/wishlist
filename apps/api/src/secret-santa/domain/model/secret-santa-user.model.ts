import type { AttendeeId, SecretSantaId, SecretSantaUserId } from '@wishlist/common';

import { generateRandomToken } from '../../../core/common/random-token';

const REVEAL_TOKEN_LENGTH = 32;

export type SecretSantaUserProps = {
  id: SecretSantaUserId;
  attendeeId: AttendeeId;
  secretSantaId: SecretSantaId;
  drawUserId?: SecretSantaUserId;
  drawRevealedAt?: Date;
  /** The secret of the personal link that shows the draw without an account. Renewed by every draw. */
  revealToken?: string;
  exclusions: SecretSantaUserId[];
  createdAt: Date;
  updatedAt: Date;
};

export class SecretSantaUser {
  public readonly id: SecretSantaUserId;
  public readonly attendeeId: AttendeeId;
  public readonly secretSantaId: SecretSantaId;
  public readonly drawUserId?: SecretSantaUserId;
  public readonly drawRevealedAt?: Date;
  public readonly revealToken?: string;
  public readonly exclusions: SecretSantaUserId[];
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: SecretSantaUserProps) {
    this.id = props.id;
    this.attendeeId = props.attendeeId;
    this.secretSantaId = props.secretSantaId;
    this.drawUserId = props.drawUserId;
    this.drawRevealedAt = props.drawRevealedAt;
    this.revealToken = props.revealToken;
    this.exclusions = props.exclusions;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(props: {
    id: SecretSantaUserId;
    attendeeId: AttendeeId;
    secretSantaId: SecretSantaId;
  }): SecretSantaUser {
    const now = new Date();
    return new SecretSantaUser({
      id: props.id,
      attendeeId: props.attendeeId,
      secretSantaId: props.secretSantaId,
      exclusions: [],
      createdAt: now,
      updatedAt: now,
    });
  }

  hasDrawnUser(): boolean {
    return this.drawUserId !== undefined;
  }

  hasRevealedDraw(): boolean {
    return this.drawRevealedAt !== undefined;
  }

  isExcluded(userId: SecretSantaUserId): boolean {
    return this.exclusions.includes(userId);
  }

  canDrawUser(targetUserId: SecretSantaUserId): boolean {
    return targetUserId !== this.id && !this.isExcluded(targetUserId);
  }

  assignDraw(drawUserId: SecretSantaUserId): SecretSantaUser {
    if (!this.canDrawUser(drawUserId)) {
      throw new Error('Cannot draw this user');
    }

    return new SecretSantaUser({
      ...this,
      drawUserId,
      drawRevealedAt: undefined,
      revealToken: generateRandomToken(REVEAL_TOKEN_LENGTH),
      updatedAt: new Date(),
    });
  }

  revealDraw(): SecretSantaUser {
    if (!this.hasDrawnUser()) {
      throw new Error('Cannot reveal a draw that has not been assigned');
    }

    if (this.hasRevealedDraw()) {
      return this;
    }

    return new SecretSantaUser({
      ...this,
      drawRevealedAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /** Their personal link shows who they drew: it closes with their account. */
  closeRevealLink(): SecretSantaUser {
    return new SecretSantaUser({ ...this, revealToken: undefined, updatedAt: new Date() });
  }

  addExclusion(userId: SecretSantaUserId): SecretSantaUser {
    if (userId === this.id) {
      throw new Error('Cannot exclude self');
    }

    if (this.isExcluded(userId)) {
      return this;
    }

    return new SecretSantaUser({
      ...this,
      exclusions: [...this.exclusions, userId],
      updatedAt: new Date(),
    });
  }

  removeExclusion(userId: SecretSantaUserId): SecretSantaUser {
    return new SecretSantaUser({
      ...this,
      exclusions: this.exclusions.filter(id => id !== userId),
      updatedAt: new Date(),
    });
  }

  updateExclusions(exclusions: SecretSantaUserId[]): SecretSantaUser {
    const validExclusions = exclusions.filter(id => id !== this.id);

    return new SecretSantaUser({
      ...this,
      exclusions: validExclusions,
      updatedAt: new Date(),
    });
  }

  withoutExclusions(): SecretSantaUser {
    return new SecretSantaUser({ ...this, exclusions: [] });
  }

  resetDraw(): SecretSantaUser {
    return new SecretSantaUser({
      ...this,
      drawUserId: undefined,
      drawRevealedAt: undefined,
      revealToken: undefined,
      updatedAt: new Date(),
    });
  }
}
