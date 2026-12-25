import type { EventId, ICurrentUser, UserId, WishlistId } from '@wishlist/common';
import type { Event } from '../../event/domain/model/event.model';
import type { User } from '../../user/domain/model/user.model';

import { generateRandomToken } from '../../core/common/random-token';
import { WishlistMode } from './wishlist-mode.enum';
import { WishlistOccasion } from './wishlist-occasion.enum';

const PUBLIC_TOKEN_LENGTH = 24;

export type WishlistProps = {
  id: WishlistId;
  title: string;
  description?: string;
  ownerId: UserId;
  coOwnerId?: UserId;
  mode: WishlistMode;
  logoUrl?: string;
  eventIds: EventId[];
  isPublic: boolean;
  /** The secret of the public link. Outlives a return to private, see `makePrivate`. */
  publicToken?: string;
  occasion?: WishlistOccasion;
  /** ISO date (yyyy-MM-dd). */
  occasionDate?: string;
  createdAt: Date;
  updatedAt: Date;
};

export class Wishlist {
  public readonly id: WishlistId;
  public readonly title: string;
  public readonly description?: string;
  public readonly ownerId: UserId;
  public readonly coOwnerId?: UserId;
  public readonly mode: WishlistMode;
  public readonly logoUrl?: string;
  public readonly eventIds: EventId[];
  public readonly isPublic: boolean;
  public readonly publicToken?: string;
  public readonly occasion?: WishlistOccasion;
  public readonly occasionDate?: string;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: WishlistProps) {
    this.id = props.id;
    this.title = props.title;
    this.description = props.description;
    this.ownerId = props.ownerId;
    this.coOwnerId = props.coOwnerId;
    this.mode = props.mode;
    this.logoUrl = props.logoUrl;
    this.eventIds = props.eventIds;
    this.isPublic = props.isPublic;
    this.publicToken = props.publicToken;
    this.occasion = props.occasion;
    this.occasionDate = props.occasionDate;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(params: {
    id: WishlistId;
    title: string;
    eventIds: EventId[];
    description?: string;
    ownerId: UserId;
    mode: WishlistMode;
    logoUrl?: string;
    occasion?: WishlistOccasion;
    occasionDate?: string;
  }): Wishlist {
    const now = new Date();

    return new Wishlist({
      id: params.id,
      title: params.title,
      description: params.description,
      ownerId: params.ownerId,
      mode: params.mode,
      logoUrl: params.logoUrl,
      eventIds: params.eventIds,
      isPublic: false,
      occasion: params.occasion,
      occasionDate: params.occasionDate,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Null removes the description, undefined leaves the title or the description as it is. */
  update(params: { title?: string; description?: string | null }) {
    return new Wishlist({
      ...this,
      title: params.title ?? this.title,
      description: params.description === undefined ? this.description : (params.description ?? undefined),
      updatedAt: new Date(),
    });
  }

  updateLogoUrl(logoUrl?: string) {
    return new Wishlist({
      ...this,
      logoUrl,
      updatedAt: new Date(),
    });
  }

  /** Null removes the occasion or its date, undefined leaves it as it is. */
  updateOccasion(params: { occasion?: WishlistOccasion | null; occasionDate?: string | null }) {
    return new Wishlist({
      ...this,
      occasion: params.occasion === undefined ? this.occasion : (params.occasion ?? undefined),
      occasionDate: params.occasionDate === undefined ? this.occasionDate : (params.occasionDate ?? undefined),
      updatedAt: new Date(),
    });
  }

  /** Anyone holding the link can read the list. */
  makePublic() {
    return new Wishlist({
      ...this,
      isPublic: true,
      publicToken: this.publicToken ?? generateRandomToken(PUBLIC_TOKEN_LENGTH),
      updatedAt: new Date(),
    });
  }

  /** The link stops working, but is kept: an invitation already printed works again if the list reopens. */
  makePrivate() {
    return new Wishlist({ ...this, isPublic: false, updatedAt: new Date() });
  }

  /** For a link that went too far: the one sent so far never works again, even once the list reopens. */
  renewPublicLink() {
    return new Wishlist({
      ...this,
      publicToken: generateRandomToken(PUBLIC_TOKEN_LENGTH),
      updatedAt: new Date(),
    });
  }

  /** A private list is only seen through its events; a public one has its link. */
  canStandWithoutEvent(): boolean {
    return this.isPublic;
  }

  /**
   * In a standalone Secret Santa, everyone has a list for oneself: seeing who offers what would spoil the draw.
   */
  canBeLinkedTo(event: Event): boolean {
    return this.mode === WishlistMode.SURPRISE || !event.isStandaloneSecretSanta();
  }

  isLinkedToEvent(id: EventId): boolean {
    return this.eventIds.includes(id);
  }

  linkEvent(eventId: EventId) {
    return new Wishlist({
      ...this,
      eventIds: [...this.eventIds, eventId],
      updatedAt: new Date(),
    });
  }

  unlinkEvent(eventId: EventId) {
    return new Wishlist({
      ...this,
      eventIds: this.eventIds.filter(id => id !== eventId),
      updatedAt: new Date(),
    });
  }

  isOwner(userId: UserId) {
    return this.ownerId === userId;
  }

  isCoOwner(userId: UserId) {
    return this.coOwnerId === userId;
  }

  isOwnerOrCoOwner(userId: UserId) {
    return this.isOwner(userId) || this.isCoOwner(userId);
  }

  /** The managers (owner and co-owner) and the admins can edit or delete the list. */
  canBeModifiedBy(currentUser: ICurrentUser): boolean {
    return this.isOwnerOrCoOwner(currentUser.id) || currentUser.isAdmin;
  }

  /** Only the owner (or an admin) can remove the co-owner. */
  canRemoveCoOwner(currentUser: ICurrentUser): boolean {
    return this.isOwner(currentUser.id) || currentUser.isAdmin;
  }

  /** Only an admin can hand the list to other managers or switch its mode. */
  canChangeManagementBy(currentUser: ICurrentUser): boolean {
    return currentUser.isAdmin;
  }

  /**
   * Whether the reservations and the items suggested by the others are hidden from this user:
   * true for the managers of a list in surprise mode.
   */
  isSurpriseFor(userId: UserId): boolean {
    return this.mode === WishlistMode.SURPRISE && this.isOwnerOrCoOwner(userId);
  }

  /**
   * Whether the public page keeps to itself what is already reserved. A visitor without an account may be a manager
   * of the list who signed out, so the surprise holds for them too.
   */
  hidesReservationsFrom(viewerId: UserId | undefined): boolean {
    if (viewerId === undefined) return this.mode === WishlistMode.SURPRISE;
    return this.isSurpriseFor(viewerId);
  }

  canHaveCoOwner(): boolean {
    return this.mode === WishlistMode.SHARED;
  }

  addCoOwner(coOwner: User) {
    return new Wishlist({
      ...this,
      coOwnerId: coOwner.id,
      updatedAt: new Date(),
    });
  }

  removeCoOwner() {
    return new Wishlist({
      ...this,
      coOwnerId: undefined,
      updatedAt: new Date(),
    });
  }

  /** When the owner deletes their account: the list goes on with the person who managed it with them. */
  handToCoOwner() {
    if (!this.coOwnerId) throw new Error('The wishlist has no co-owner');

    return new Wishlist({ ...this, ownerId: this.coOwnerId, coOwnerId: undefined, updatedAt: new Date() });
  }

  /**
   * Replaces the managers and the mode at once, since they constrain each other: only a list in shared mode can
   * have a co-owner, and the co-owner cannot be the owner. The caller checks these rules on the result.
   */
  changeManagement(params: { ownerId: UserId; coOwnerId?: UserId; mode: WishlistMode }) {
    return new Wishlist({
      ...this,
      ownerId: params.ownerId,
      coOwnerId: params.coOwnerId,
      mode: params.mode,
      updatedAt: new Date(),
    });
  }
}
