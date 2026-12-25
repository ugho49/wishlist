import type { UserId } from '@wishlist/common';

/** The owner of a new account proved that the address is theirs: by a code, a link received by email, or Google. */
export class UserEmailVerifiedEvent {
  public readonly userId: UserId;
  public readonly email: string;

  constructor(props: { userId: UserId; email: string }) {
    this.userId = props.userId;
    this.email = props.email;
  }
}
