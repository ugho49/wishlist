import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { type AttendeeId, type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';

export type GetVisiblePendingEmailsInput = {
  currentUser: ICurrentUser;
  attendeeIds: AttendeeId[];
};

/** Same rule as `GetVisibleEmailsUseCase`, for the invitees without an account: only the organizers see their address. */
@Injectable()
export class GetVisiblePendingEmailsUseCase {
  constructor(private readonly attendeeRepository: EventAttendeeRepository) {}

  async execute({ currentUser, attendeeIds }: GetVisiblePendingEmailsInput): Promise<Map<AttendeeId, string>> {
    if (!currentUser.isAdmin) {
      return await this.attendeeRepository.findPendingEmailsVisibleTo(currentUser.id, attendeeIds);
    }

    const attendees = await this.attendeeRepository.findByIds(attendeeIds);
    return new Map(attendees.flatMap(({ id, pendingEmail }) => (pendingEmail ? [[id, pendingEmail]] : [])));
  }
}
