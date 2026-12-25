import type { EventId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { SecretSanta } from '../../secret-santa/domain/model/secret-santa.model';
import type { SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../secret-santa/domain/repository/secret-santa-user.repository';
import type { Event } from '../domain/model/event.model';
import type { EventAttendee } from '../domain/model/event-attendee.model';
import type { EventRepository } from '../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../domain/repository/event-attendee.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';
import { sortBy } from 'lodash';

export type EventWithDraw = { event: Event; secretSanta?: SecretSanta };

/** Ends an event, or takes someone whose data is erased out of theirs, without breaking the draws made for the others. */
@Injectable()
export class EventDeparture {
  private readonly logger = getLogger(EventDeparture.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
  ) {}

  /** Always locks in the same order, so that two departures never wait for each other. */
  async lock(eventIds: EventId[], tx: DrizzleTransaction): Promise<EventWithDraw[]> {
    const secretSantas = await this.secretSantaRepository.findByEventIds(eventIds, tx);
    const secretSantaByEventId = new Map<EventId, SecretSanta>();
    for (const { id } of sortBy(secretSantas, 'id')) {
      const secretSanta = await this.secretSantaRepository.lockByIdOrFail(id, tx);
      secretSantaByEventId.set(secretSanta.eventId, secretSanta);
    }

    const locked: EventWithDraw[] = [];
    for (const eventId of sortBy(eventIds)) {
      const event = await this.eventRepository.lockByIdOrFail(eventId, tx);
      locked.push({ event, secretSanta: secretSantaByEventId.get(eventId) });
    }
    return locked;
  }

  /** Like {@link lock}, for a single event. */
  async lockOne(eventId: EventId, tx: DrizzleTransaction): Promise<EventWithDraw> {
    const [locked] = await this.lock([eventId], tx);
    return locked as EventWithDraw;
  }

  /** In a draw already made, their place stays, with nothing about them: somebody has to offer them a gift. */
  async leave(attendee: EventAttendee, { secretSanta }: EventWithDraw, tx: DrizzleTransaction): Promise<void> {
    const participation = secretSanta?.users.find(user => user.attendeeId === attendee.id);

    if (participation && secretSanta?.isStarted()) {
      this.logger.info('Keeping their place in the draw...', {
        attendeeId: attendee.id,
        secretSantaId: secretSanta.id,
      });
      await this.secretSantaUserRepository.saveAll([participation.closeRevealLink()], tx);
      await this.attendeeRepository.save(attendee.leave(new Date()), tx);
      return;
    }

    if (participation) await this.secretSantaUserRepository.delete(participation, tx);
    await this.attendeeRepository.delete(attendee.id, tx);
  }

  /** The Secret Santa goes first: its participants reference the attendees, which go with the event. */
  async deleteEvent({ event, secretSanta }: EventWithDraw, tx: DrizzleTransaction): Promise<void> {
    this.logger.info('Deleting event...', { eventId: event.id, secretSantaId: secretSanta?.id });
    if (secretSanta) await this.secretSantaRepository.delete(secretSanta.id, tx);
    await this.eventRepository.delete(event.id, tx);
  }
}
