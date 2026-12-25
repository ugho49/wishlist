import type { UserId } from '@wishlist/common';

export class EmailVerificationRequestedEvent {
  public readonly userId: UserId;
  public readonly email: string;
  public readonly verificationCode: string;

  constructor(props: { userId: UserId; email: string; verificationCode: string }) {
    this.userId = props.userId;
    this.email = props.email;
    this.verificationCode = props.verificationCode;
  }
}
