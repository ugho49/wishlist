import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { getLogger } from '@znight/observability';
import { zipWith } from 'lodash';

import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { type AssignableRole, AttendeeRole } from '../../domain/attendee-role.enum';
import { AttendeeAddedEvent } from '../../domain/event/attendee-added.event';
import { Event } from '../../domain/model/event.model';
import { EventAttendee } from '../../domain/model/event-attendee.model';
import { AttendeeInviter, uniqueInvitations } from '../attendee-inviter';
import { type Invitee, InviteeEmails } from '../invitee-emails';

type NewEventAttendee = Invitee & { role?: AssignableRole };

type NewEvent = {
  title: string;
  description?: string;
  icon?: string;
  eventDate: Date;
  attendees?: NewEventAttendee[];
};

export type CreateEventInput = {
  currentUser: ICurrentUser;
  newEvent: NewEvent;
};

export type CreateEventOutput = {
  event: Event;
};

@Injectable()
export class CreateEventUseCase {
  private readonly logger = getLogger(CreateEventUseCase.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly userRepository: UserRepository,
    private readonly eventBus: EventPublisher,
    private readonly inviteeEmails: InviteeEmails,
    private readonly attendeeInviter: AttendeeInviter,
  ) {}

  async execute(input: CreateEventInput): Promise<CreateEventOutput> {
    this.logger.info('Create event request received', { input });
    const newAttendees = input.newEvent.attendees ?? [];
    const emails = await this.inviteeEmails.resolve(input.currentUser.id, newAttendees);
    // Never the current user, added below as the creator
    const invitations = uniqueInvitations(
      zipWith(newAttendees, emails, ({ role }, email) => ({ email, role })),
      [input.currentUser.email],
    );

    const currentUser = await this.userRepository.findByIdOrFail(input.currentUser.id);
    // Without guests, the event is created all the same: they are invited later
    if (invitations.length > 0) currentUser.assertCanEmailOthers();

    const eventId = this.eventRepository.newId();
    const invitedAttendees = await this.attendeeInviter.invite({
      eventId,
      invitedBy: input.currentUser.id,
      invitations,
    });

    const creator = EventAttendee.createFromExistingUser({
      id: this.attendeeRepository.newId(),
      eventId,
      user: currentUser,
      role: AttendeeRole.CREATOR,
    });

    const event = Event.create({
      id: eventId,
      title: input.newEvent.title,
      description: input.newEvent.description,
      icon: input.newEvent.icon,
      eventDate: input.newEvent.eventDate,
      attendees: [creator, ...invitedAttendees],
    });

    this.logger.info('Saving event...', { event });
    await this.eventRepository.create(event);

    for (const newAttendee of invitedAttendees) {
      await this.eventBus.publish(new AttendeeAddedEvent({ event, newAttendee, invitedBy: currentUser }));
    }

    return { event };
  }
}
