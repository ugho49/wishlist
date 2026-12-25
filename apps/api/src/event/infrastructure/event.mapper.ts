import type { Event } from '../domain/model/event.model';

import { DateTime } from 'luxon';
import { match } from 'ts-pattern';

import {
  AttendeeRole as GqlAttendeeRole,
  type Event as GqlEvent,
  type EventAttendee as GqlEventAttendee,
  EventAttendeeStatus as GqlEventAttendeeStatus,
  EventKind as GqlEventKind,
} from '../../gql/generated-types';
import { userMapper } from '../../user/infrastructure/user.mapper';
import { AttendeeRole } from '../domain/attendee-role.enum';
import { EventKind } from '../domain/event-kind.enum';
import { type EventAttendee, LEFT_ATTENDEE_NAME } from '../domain/model/event-attendee.model';

function toGqlEvent(event: Event): GqlEvent {
  return {
    __typename: 'Event',
    id: event.id,
    title: event.title,
    description: event.description,
    icon: event.icon,
    eventDate: DateTime.fromJSDate(event.eventDate).toISODate() || '',
    kind: toGqlEventKind(event.kind),
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
    wishlistIds: event.wishlistIds,
    attendees: event.presentAttendees().map(attendee => toGqlEventAttendee(attendee)),
  };
}

function toGqlEventKind(kind: EventKind): GqlEventKind {
  return match(kind)
    .with(EventKind.EVENT, () => GqlEventKind.Event)
    .with(EventKind.SECRET_SANTA, () => GqlEventKind.SecretSanta)
    .exhaustive();
}

function toGqlAttendeeRole(role: AttendeeRole): GqlAttendeeRole {
  return match(role)
    .with(AttendeeRole.CREATOR, () => GqlAttendeeRole.Creator)
    .with(AttendeeRole.ADMIN, () => GqlAttendeeRole.Admin)
    .with(AttendeeRole.PARTICIPANT, () => GqlAttendeeRole.Participant)
    .exhaustive();
}

function toGqlAttendeeStatus(attendee: EventAttendee): GqlEventAttendeeStatus {
  if (attendee.hasLeft()) return GqlEventAttendeeStatus.Left;
  return attendee.isLinkedToUser() ? GqlEventAttendeeStatus.Joined : GqlEventAttendeeStatus.Invited;
}

function toGqlEventAttendee(eventAttendee: EventAttendee): GqlEventAttendee {
  return {
    __typename: 'EventAttendee',
    id: eventAttendee.id,
    user: eventAttendee.user ? userMapper.toGqlUser(eventAttendee.user) : undefined,
    status: toGqlAttendeeStatus(eventAttendee),
    pendingName: eventAttendee.hasLeft() ? LEFT_ATTENDEE_NAME : eventAttendee.pendingName,
    role: toGqlAttendeeRole(eventAttendee.role),
    lastRemindedAt: eventAttendee.lastRemindedAt?.toISOString(),
    canBeReminded: eventAttendee.canBeRemindedAt(new Date()),
  };
}

/**
 * For whoever drew them: nothing else tells who a guest without a name is, so their address stands for it.
 * Everywhere else only the organizers see it (`EventAttendee.pendingEmail`).
 */
function toGqlDrawnAttendee(attendee: EventAttendee): GqlEventAttendee {
  return {
    ...toGqlEventAttendee(attendee),
    pendingName: attendee.isLinkedToUser() ? undefined : attendee.getFullNameOrPendingEmail(),
  };
}

export const eventMapper = {
  toGqlEvent,
  toGqlEventAttendee,
  toGqlDrawnAttendee,
  toGqlAttendeeRole,
};
