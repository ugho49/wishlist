import type { AttendeeId, EventId, SecretSantaId, SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaUser } from './secret-santa-user.model';

import { SecretSantaDrawService } from '@wishlist/common';
import { NotFoundException } from '@znight/http';
import { without } from 'lodash';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { generateRandomToken } from '../../../core/common/random-token';
import { SecretSantaStatus } from '../secret-santa-status.enum';

const SHARE_TOKEN_LENGTH = 20;

export type SecretSantaProps = {
  id: SecretSantaId;
  description?: string;
  budget?: number;
  status: SecretSantaStatus;
  eventId: EventId;
  /** The secret of the link that lets anyone holding it join. Only a standalone Secret Santa has one. */
  shareToken?: string;
  users: SecretSantaUser[];
  createdAt: Date;
  updatedAt: Date;
};

export class SecretSanta {
  public readonly id: SecretSantaId;
  public readonly description?: string;
  public readonly budget?: number;
  public readonly status: SecretSantaStatus;
  public readonly eventId: EventId;
  public readonly shareToken?: string;
  public readonly users: SecretSantaUser[];
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: SecretSantaProps) {
    this.id = props.id;
    this.description = props.description;
    this.budget = props.budget;
    this.status = props.status;
    this.eventId = props.eventId;
    this.shareToken = props.shareToken;
    this.users = props.users;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(props: {
    id: SecretSantaId;
    description?: string;
    budget?: number;
    eventId: EventId;
    joinableByLink?: boolean;
  }): SecretSanta {
    const now = new Date();
    return new SecretSanta({
      id: props.id,
      description: props.description,
      budget: props.budget,
      status: SecretSantaStatus.CREATED,
      eventId: props.eventId,
      shareToken: props.joinableByLink ? generateRandomToken(SHARE_TOKEN_LENGTH) : undefined,
      users: [],
      createdAt: now,
      updatedAt: now,
    });
  }

  isStarted(): boolean {
    return this.status === SecretSantaStatus.STARTED;
  }

  isCreated(): boolean {
    return this.status === SecretSantaStatus.CREATED;
  }

  canBeModified(): boolean {
    return this.isCreated();
  }

  /** Once the draw is made, everyone knows who they offer a gift to: it has to be cancelled first. */
  assertCanBeModified(): void {
    if (!this.canBeModified()) {
      throw new BusinessRuleException('SECRET_SANTA_ALREADY_STARTED', 'Secret santa already started');
    }
  }

  update(updates: { description?: string; budget?: number }): SecretSanta {
    this.assertCanBeModified();

    return new SecretSanta({
      ...this,
      ...updates,
      updatedAt: new Date(),
    });
  }

  /** Gives a new link each time: one that was closed, or replaced, never works again. */
  openJoinLink(): SecretSanta {
    return new SecretSanta({ ...this, shareToken: generateRandomToken(SHARE_TOKEN_LENGTH), updatedAt: new Date() });
  }

  closeJoinLink(): SecretSanta {
    return new SecretSanta({ ...this, shareToken: undefined, updatedAt: new Date() });
  }

  /** What to show someone who only takes part: not the link that lets people in, nor who must not draw whom. */
  asSeenByParticipant(): SecretSanta {
    return new SecretSanta({
      ...this,
      shareToken: undefined,
      users: this.users.map(user => user.withoutExclusions()),
    });
  }

  hasUser(attendeeId: AttendeeId): boolean {
    return this.users.some(user => user.attendeeId === attendeeId);
  }

  canAddUsers(attendeeIds: AttendeeId[]): boolean {
    if (!this.canBeModified()) {
      return false;
    }

    return !attendeeIds.some(id => this.hasUser(id));
  }

  addUsers(users: SecretSantaUser[]): SecretSanta {
    this.assertCanBeModified();

    return this.withUsers([...this.users, ...users]);
  }

  /** Nobody has to avoid drawing them anymore. */
  removeUser(userId: SecretSantaUserId): SecretSanta {
    this.assertCanBeModified();

    return this.withUsers(
      this.users
        .filter(user => user.id !== userId)
        .map(user => (user.isExcluded(userId) ? user.updateExclusions(without(user.exclusions, userId)) : user)),
    );
  }

  updateUserExclusions(userId: SecretSantaUserId, exclusions: SecretSantaUserId[]): SecretSanta {
    this.assertCanBeModified();

    // Validate exclusions exist in this secret santa
    const validExclusions = exclusions.filter(exclusionId => this.users.some(user => user.id === exclusionId));

    return this.updateUser(userId, user => user.updateExclusions(validExclusions));
  }

  revealDrawOf(userId: SecretSantaUserId): SecretSanta {
    return this.updateUser(userId, user => user.revealDraw());
  }

  /** Their personal link shows who they drew: it closes with their account. */
  closeRevealLinkOf(userId: SecretSantaUserId): SecretSanta {
    return this.updateUser(userId, user => user.closeRevealLink());
  }

  startAndAssignDraw(): SecretSanta {
    this.assertCanBeModified();

    const drawService = new SecretSantaDrawService(
      this.users.map(user => ({
        id: user.id,
        exclusions: user.exclusions,
      })),
    );

    const assignments = drawService.assignSecretSantas();

    const updatedUsers = this.users.map(user => {
      const assignment = assignments.find(a => a.userId === user.id);
      if (!assignment) {
        throw new Error(`No assignment found for user ${user.id}`);
      }
      return user.assignDraw(assignment.drawUserId as SecretSantaUserId);
    });

    return new SecretSanta({
      ...this,
      users: updatedUsers,
      status: SecretSantaStatus.STARTED,
      updatedAt: new Date(),
    });
  }

  cancel(): SecretSanta {
    if (this.isCreated()) {
      throw new Error('Secret Santa not yet started');
    }

    const resetUsers = this.users.map(user => user.resetDraw());

    return new SecretSanta({
      ...this,
      users: resetUsers,
      status: SecretSantaStatus.CREATED,
      updatedAt: new Date(),
    });
  }

  private updateUser(userId: SecretSantaUserId, update: (user: SecretSantaUser) => SecretSantaUser): SecretSanta {
    if (!this.users.some(user => user.id === userId)) {
      throw new NotFoundException('Secret santa user not found');
    }

    return this.withUsers(this.users.map(user => (user.id === userId ? update(user) : user)));
  }

  private withUsers(users: SecretSantaUser[]): SecretSanta {
    return new SecretSanta({ ...this, users, updatedAt: new Date() });
  }
}
