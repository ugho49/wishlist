import type { UserEmailChangeVerificationId } from '@wishlist/common';
import type { User } from './user.model';

import { hashToken } from '../../../core/common/random-token';

export type UserEmailChangeVerificationProps = {
  id: UserEmailChangeVerificationId;
  user: User;
  newEmail: string;
  tokenHash: string;
  expiredAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export class UserEmailChangeVerification {
  public readonly id: UserEmailChangeVerificationId;
  public readonly user: User;
  public readonly newEmail: string;
  /** The secret itself is only in the email. */
  public readonly tokenHash: string;
  public readonly expiredAt: Date;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: UserEmailChangeVerificationProps) {
    this.id = props.id;
    this.user = props.user;
    this.newEmail = props.newEmail;
    this.tokenHash = props.tokenHash;
    this.expiredAt = props.expiredAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(params: {
    id: UserEmailChangeVerificationId;
    user: User;
    newEmail: string;
    token: string;
    expiredAt: Date;
  }): UserEmailChangeVerification {
    const now = new Date();
    return new UserEmailChangeVerification({
      id: params.id,
      user: params.user,
      newEmail: params.newEmail,
      tokenHash: hashToken(params.token),
      expiredAt: params.expiredAt,
      createdAt: now,
      updatedAt: now,
    });
  }

  isExpired(): boolean {
    return new Date() > this.expiredAt;
  }

  invalidate(): UserEmailChangeVerification {
    return new UserEmailChangeVerification({
      ...this,
      expiredAt: new Date(),
      updatedAt: new Date(),
    });
  }
}
