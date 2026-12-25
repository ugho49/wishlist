import type { SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { Injectable } from '@znight/core';
import { sortBy } from 'lodash';

import { GuestLink } from '../guest-link';

export type GetGuestInvitationsInput = {
  token: string;
};

export type GuestInvitation = {
  eventTitle: string;
  eventDate: Date;
  /** They hold a draw that nobody else can open. */
  hasRunningDraw: boolean;
};

/** Every event an address without an account is invited to, for the page that removes it. */
@Injectable()
export class GetGuestInvitationsUseCase {
  constructor(
    private readonly guestLink: GuestLink,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly eventRepository: EventRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
  ) {}

  async execute({ token }: GetGuestInvitationsInput): Promise<GuestInvitation[]> {
    const email = await this.guestLink.openOrFail(token);
    const attendees = await this.attendeeRepository.findByPendingEmail(email);
    const attendeeIds = new Set(attendees.map(({ id }) => id));
    const eventIds = attendees.map(({ eventId }) => eventId);

    const [events, secretSantas] = await Promise.all([
      this.eventRepository.findByIds(eventIds),
      this.secretSantaRepository.findByEventIds(eventIds),
    ]);

    return sortBy(events, 'eventDate').map(event => {
      const secretSanta = secretSantas.find(({ eventId }) => eventId === event.id);
      const participates = secretSanta?.users.some(({ attendeeId }) => attendeeIds.has(attendeeId)) ?? false;

      return {
        eventTitle: event.title,
        eventDate: event.eventDate,
        hasRunningDraw: participates && secretSanta?.isStarted() === true && !event.isFinished(),
      };
    });
  }
}
