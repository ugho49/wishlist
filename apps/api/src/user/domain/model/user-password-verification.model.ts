import type { UserPasswordVerificationId } from '@wishlist/common';
import type { User } from './user.model';

import { hashToken } from '../../../core/common/random-token';

export type UserPasswordVerificationProps = {
  id: UserPasswordVerificationId;
  user: User;
  tokenHash: string;
  expiredAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export class UserPasswordVerification {
  public readonly id: UserPasswordVerificationId;
  public readonly user: User;
  /** The secret itself is only in the email. */
  public readonly tokenHash: string;
  public readonly expiredAt: Date;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: UserPasswordVerificationProps) {
    this.id = props.id;
    this.user = props.user;
    this.tokenHash = props.tokenHash;
    this.expiredAt = props.expiredAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(params: {
    id: UserPasswordVerificationId;
    user: User;
    token: string;
    expiredAt: Date;
  }): UserPasswordVerification {
    const now = new Date();
    return new UserPasswordVerification({
      id: params.id,
      user: params.user,
      tokenHash: hashToken(params.token),
      expiredAt: params.expiredAt,
      createdAt: now,
      updatedAt: now,
    });
  }

  matches(token: string): boolean {
    return this.tokenHash === hashToken(token);
  }

  isExpired(): boolean {
    return new Date() > this.expiredAt;
  }
}
