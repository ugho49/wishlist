import type { UserId } from '@wishlist/common';

export type UserEmailVerificationProps = {
  userId: UserId;
  codeHash: string;
  expiredAt: Date;
};

/** The last code sent to a new user, to prove that they read the address they signed up with. */
export class UserEmailVerification {
  public readonly userId: UserId;
  /** A slow hash: the codes are so few that a fast one would give them away. */
  public readonly codeHash: string;
  public readonly expiredAt: Date;

  constructor(props: UserEmailVerificationProps) {
    this.userId = props.userId;
    this.codeHash = props.codeHash;
    this.expiredAt = props.expiredAt;
  }

  isExpired(): boolean {
    return new Date() > this.expiredAt;
  }
}
