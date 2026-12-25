import type { AttendeeId } from '@wishlist/common';
import type { EventAttendeeRepository } from '../domain/repository/event-attendee.repository';

import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';

import { LinkSigner } from '../../auth/infrastructure/link-signer';

/** The link at the foot of the emails sent to someone without an account: whoever holds it received one of them. */
@Injectable()
export class GuestLink {
  constructor(
    private readonly linkSigner: LinkSigner,
    private readonly attendeeRepository: EventAttendeeRepository,
  ) {}

  /** Their address, as long as an invitation holds it: neither removed since, nor given to an account. */
  async openOrFail(token: string): Promise<string> {
    const attendeeId = this.linkSigner.verify('guest', token) as AttendeeId | undefined;
    const attendee = attendeeId && (await this.attendeeRepository.findById(attendeeId));

    if (!attendee?.pendingEmail) throw new NotFoundException('Invitation not found');

    return attendee.pendingEmail;
  }
}
