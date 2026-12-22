import type { Event } from '../domain/model/event.model';
import type { EventAttendee } from '../domain/model/event-attendee.model';

import { DateTime } from 'luxon';
import { match } from 'ts-pattern';

import {
  AttendeeRole as GqlAttendeeRole,
  type Event as GqlEvent,
  type EventAttendee as GqlEventAttendee,
  EventKind as GqlEventKind,
} from '../../gql/generated-types';
import { userMapper } from '../../user/infrastructure/user.mapper';
import { AttendeeRole } from '../domain/attendee-role.enum';
import { EventKind } from '../domain/event-kind.enum';

function toGqlEvent(event: Event): GqlEvent {
  return {
    __typename: 'Event',
    id: event.id,
    title: event.title,
    description: event.description,
    icon: event.icon,
    eventDate: DateTime.fromJSDate(event.eventDate).toISODate() || '',
    kind: toGqlEventKind(event.kind),
    shareToken: event.shareToken,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
    wishlistIds: event.wishlistIds,
    attendees: event.attendees.map(attendee => toGqlEventAttendee(attendee)),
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

function toGqlEventAttendee(eventAttendee: EventAttendee): GqlEventAttendee {
  return {
    __typename: 'EventAttendee',
    id: eventAttendee.id,
    user: eventAttendee.user ? userMapper.toGqlUser(eventAttendee.user) : undefined,
    pendingEmail: eventAttendee.pendingEmail,
    pendingName: eventAttendee.pendingName,
    role: toGqlAttendeeRole(eventAttendee.role),
    lastRemindedAt: eventAttendee.lastRemindedAt?.toISOString(),
    canBeReminded: eventAttendee.canBeRemindedAt(new Date()),
  };
}

export const eventMapper = {
  toGqlEvent,
  toGqlEventAttendee,
  toGqlAttendeeRole,
};
