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
import { AttendeeRole } from '../domain/attendee-role.enum';
import { EventKind } from '../domain/event-kind.enum';

export const EventIdSchema = z.string().transform(val => val as EventId);
export const AttendeeIdSchema = z.string().transform(val => val as AttendeeId);
export const UserIdSchema = z.string().transform(val => val as UserId);

// The GraphQL AttendeeRole enum wire values (CREATOR / ADMIN / PARTICIPANT) map to the
// domain AttendeeRole enum values (creator / admin / participant).
export const GqlAttendeeRoleSchema = z.enum(GqlAttendeeRole);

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
    role: GqlAttendeeRoleSchema.optional(),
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

export const UpdateEventInputSchema = z.object({
  title: z.string().nonempty().max(INPUT_LIMITS.title),
  description: z.string().max(INPUT_LIMITS.description).optional(),
  icon: iconSchema.optional(),
  eventDate: z.iso.date({ message: 'eventDate must be in format YYYY-MM-DD' }),
}) satisfies z.ZodType<UpdateEventInput>;

export const RemindEventAttendeeIdsSchema = z.array(AttendeeIdSchema).min(1).max(INPUT_LIMITS.invitedAttendees);

export const AddEventAttendeeInputSchema = InviteeSchema satisfies z.ZodType<AddEventAttendeeInput>;

/** The input has either an email or a user id, checked by its schema: the types of GraphQL cannot say it. */
export function toNewAttendee({ email, userId, role }: AddEventAttendeeInput): Invitee & { role?: AttendeeRole } {
  const domainRole = toDomainAttendeeRole(role ?? undefined);
  return userId ? { userId, role: domainRole } : { email: email ?? '', role: domainRole };
}

// Maps GraphQL enum value (CREATOR / ADMIN / PARTICIPANT) to the domain AttendeeRole enum.
export function toDomainAttendeeRole(role: GqlAttendeeRole): AttendeeRole;
export function toDomainAttendeeRole(role?: GqlAttendeeRole): AttendeeRole | undefined;
export function toDomainAttendeeRole(role?: GqlAttendeeRole): AttendeeRole | undefined {
  if (!role) return undefined;
  return match(role)
    .with(GqlAttendeeRole.Creator, () => AttendeeRole.CREATOR)
    .with(GqlAttendeeRole.Admin, () => AttendeeRole.ADMIN)
    .with(GqlAttendeeRole.Participant, () => AttendeeRole.PARTICIPANT)
    .exhaustive();
}

export function toDomainEventKind(kind: GqlEventKind): EventKind {
  return match(kind)
    .with(GqlEventKind.Event, () => EventKind.EVENT)
    .with(GqlEventKind.SecretSanta, () => EventKind.SECRET_SANTA)
    .exhaustive();
}
