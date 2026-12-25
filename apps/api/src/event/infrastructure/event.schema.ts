import { type AttendeeId, type EventId, INPUT_LIMITS, type UserId } from '@wishlist/common';
import { match } from 'ts-pattern';
import z from 'zod';

import {
  PaginationFiltersSchema,
  SearchCriteriaSchema,
  UpcomingDateSchema,
} from '../../core/graphql/common-type.schema';
import {
  type AddEventAttendeeInput,
  type AdminEventPaginationFilters,
  type CreateEventInput,
  type EventPaginationFilters,
  AttendeeRole as GqlAttendeeRole,
  EventKind as GqlEventKind,
  type UpdateEventInput,
} from '../../gql/generated-types';
import { type Invitee } from '../application/invitee-emails';
import { type AssignableRole, AttendeeRole } from '../domain/attendee-role.enum';
import { EventKind } from '../domain/event-kind.enum';

export const EventIdSchema = z.string().transform(val => val as EventId);
export const AttendeeIdSchema = z.string().transform(val => val as AttendeeId);
export const UserIdSchema = z.string().transform(val => val as UserId);

// The GraphQL AttendeeRole enum wire values (CREATOR / ADMIN / PARTICIPANT) map to the
// domain AttendeeRole enum values (creator / admin / participant).
// Without CREATOR: an event has one, from the start.
export const AssignableRoleSchema = z.enum([GqlAttendeeRole.Admin, GqlAttendeeRole.Participant]);

export type AssignableGqlRole = z.output<typeof AssignableRoleSchema>;

// The hidden event of a standalone Secret Santa is only given to those who ask for it
const EventKindFilterSchema = z.enum(GqlEventKind).default(GqlEventKind.Event);

export const EventPaginationFiltersSchema = PaginationFiltersSchema.extend({
  onlyFuture: z.boolean().default(false),
  kind: EventKindFilterSchema,
}) satisfies z.ZodType<EventPaginationFilters>;

export type EventFilters = z.output<typeof EventPaginationFiltersSchema>;

export const AdminEventPaginationFiltersSchema = z.object({
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).optional(),
  kind: EventKindFilterSchema,
  userId: UserIdSchema.optional(),
  criteria: SearchCriteriaSchema.optional(),
}) satisfies z.ZodType<AdminEventPaginationFilters>;

export type AdminEventFilters = z.output<typeof AdminEventPaginationFiltersSchema>;

const iconSchema = z
  .string()
  .max(10)
  .regex(/^[\p{Emoji}\p{Emoji_Modifier}\p{Emoji_Component}\p{Emoji_Modifier_Base}\p{Emoji_Presentation}]+$/u, {
    message: 'icon must be a valid emoji',
  });

const InviteeSchema = z
  .object({
    email: z.email().max(INPUT_LIMITS.email).toLowerCase().optional(),
    userId: UserIdSchema.optional(),
    role: AssignableRoleSchema.optional(),
  })
  .refine(({ email, userId }) => (email === undefined) !== (userId === undefined), {
    message: 'either email or userId is required',
    path: ['email'],
  });

export const CreateEventInputSchema = z.object({
  title: z.string().nonempty().max(INPUT_LIMITS.title),
  description: z.string().max(INPUT_LIMITS.description).optional(),
  icon: iconSchema.optional(),
  eventDate: UpcomingDateSchema,
  attendees: z.array(InviteeSchema).max(INPUT_LIMITS.invitedAttendees).optional(),
}) satisfies z.ZodType<CreateEventInput>;

export type CreateEventArgs = z.output<typeof CreateEventInputSchema>;

export const UpdateEventInputSchema = z.object({
  title: z.string().nonempty().max(INPUT_LIMITS.title),
  description: z.string().max(INPUT_LIMITS.description).optional(),
  icon: iconSchema.optional(),
  eventDate: z.iso.date({ message: 'eventDate must be in format YYYY-MM-DD' }),
}) satisfies z.ZodType<UpdateEventInput>;

export const RemindEventAttendeeIdsSchema = z.array(AttendeeIdSchema).min(1).max(INPUT_LIMITS.invitedAttendees);

export const AddEventAttendeeInputSchema = InviteeSchema satisfies z.ZodType<AddEventAttendeeInput>;

export type AddEventAttendeeArgs = z.output<typeof AddEventAttendeeInputSchema>;

/** The input has either an email or a user id, checked by its schema: the types of GraphQL cannot say it. */
export function toNewAttendee({ email, userId, role }: AddEventAttendeeArgs): Invitee & { role?: AssignableRole } {
  const domainRole = role && toAssignableRole(role);
  return userId ? { userId, role: domainRole } : { email: email ?? '', role: domainRole };
}

export function toAssignableRole(role: AssignableGqlRole): AssignableRole {
  return match(role)
    .with(GqlAttendeeRole.Admin, () => AttendeeRole.ADMIN as const)
    .with(GqlAttendeeRole.Participant, () => AttendeeRole.PARTICIPANT as const)
    .exhaustive();
}

export function toDomainEventKind(kind: GqlEventKind): EventKind {
  return match(kind)
    .with(GqlEventKind.Event, () => EventKind.EVENT)
    .with(GqlEventKind.SecretSanta, () => EventKind.SECRET_SANTA)
    .exhaustive();
}
