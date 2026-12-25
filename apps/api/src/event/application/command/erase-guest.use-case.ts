import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { TransactionManager } from '../../../core/database/transaction-manager';
import { EventDeparture } from '../event-departure';
import { GuestLink } from '../guest-link';

export type EraseGuestInput = {
  token: string;
};

/** Forgets the address of someone without an account, in every event it was entered in. */
@Injectable()
export class EraseGuestUseCase {
  private readonly logger = getLogger(EraseGuestUseCase.name);

  constructor(
    private readonly guestLink: GuestLink,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly eventDeparture: EventDeparture,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute({ token }: EraseGuestInput): Promise<void> {
    const email = await this.guestLink.openOrFail(token);

    await this.transactionManager.runInTransaction(async tx => {
      const invitations = await this.attendeeRepository.findByPendingEmail(email, tx);

      for (const locked of await this.eventDeparture.lock(
        invitations.map(({ eventId }) => eventId),
        tx,
      )) {
        const { event } = locked;
        // Read again once locked: they may have signed up in the meantime
        const guest = event.attendees.find(({ pendingEmail }) => pendingEmail === email);
        if (!guest) continue;

        this.logger.info('Erasing a guest...', { eventId: event.id, attendeeId: guest.id });

        // The others all left before them: a draw kept for the guests has nobody to wait for any more
        if (event.presentAttendees().length === 1) await this.eventDeparture.deleteEvent(locked, tx);
        else await this.eventDeparture.leave(guest, locked, tx);
      }
    });
  }
}
