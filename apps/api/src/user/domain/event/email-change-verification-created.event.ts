import { type UserId } from '@wishlist/common';

export class EmailChangeVerificationCreatedEvent {
  public readonly userId: UserId;
  public readonly oldEmail: string;
  public readonly newEmail: string;
  public readonly token: string;
  /** For the current address: the change can be refused with it, never confirmed. */
  public readonly refusalToken: string;

  constructor(props: { userId: UserId; oldEmail: string; newEmail: string; token: string; refusalToken: string }) {
    this.userId = props.userId;
    this.oldEmail = props.oldEmail;
    this.newEmail = props.newEmail;
    this.token = props.token;
    this.refusalToken = props.refusalToken;
  }
}
