import type {
  AddSecretSantaUsersInput,
  CreateSecretSantaInput,
  CreateStandaloneSecretSantaInput,
  SecretSantaParticipantInput,
  UpdateSecretSantaInput,
  UpdateSecretSantaUserInput,
} from '../../gql/generated-types';

import {
  type AttendeeId,
  type EventId,
  INPUT_LIMITS,
  type SecretSantaId,
  type SecretSantaUserId,
} from '@wishlist/common';
import z from 'zod';

import { UpcomingDateSchema } from '../../core/graphql/common-type.schema';

export const SecretSantaIdSchema = z.string().transform(val => val as SecretSantaId);
export const SecretSantaUserIdSchema = z.string().transform(val => val as SecretSantaUserId);
export const EventIdSchema = z.string().transform(val => val as EventId);
export const AttendeeIdSchema = z.string().transform(val => val as AttendeeId);

export const CreateSecretSantaInputSchema = z.object({
  eventId: EventIdSchema,
  description: z.string().max(INPUT_LIMITS.description).optional(),
  budget: z.number().int().positive().optional(),
}) satisfies z.ZodType<CreateSecretSantaInput>;

const SecretSantaParticipantInputSchema = z.object({
  email: z.email().max(INPUT_LIMITS.email).toLowerCase(),
  name: z.string().trim().max(INPUT_LIMITS.title).optional(),
}) satisfies z.ZodType<SecretSantaParticipantInput>;

export const SecretSantaParticipantsSchema = z
  .array(SecretSantaParticipantInputSchema)
  .min(1)
  .max(INPUT_LIMITS.invitedAttendees);

export const CreateStandaloneSecretSantaInputSchema = z.object({
  title: z.string().trim().nonempty().max(INPUT_LIMITS.title),
  eventDate: UpcomingDateSchema,
  description: z.string().max(INPUT_LIMITS.description).optional(),
  budget: z.number().int().positive().optional(),
  organizerParticipates: z.boolean().optional(),
  participants: z.array(SecretSantaParticipantInputSchema).max(INPUT_LIMITS.invitedAttendees),
}) satisfies z.ZodType<CreateStandaloneSecretSantaInput>;

/** The secret of a link, as found in the address: anything else than a known token is simply not found. */
export const LinkTokenSchema = z.string().max(40);

export const UpdateSecretSantaInputSchema = z.object({
  description: z.string().max(INPUT_LIMITS.description).optional(),
  budget: z.number().int().positive().optional(),
}) satisfies z.ZodType<UpdateSecretSantaInput>;

// Dedupe array inputs to match the REST DTOs (@Transform(uniq)); without this, duplicate ids in a
// single request create duplicate SecretSantaUser rows (canAddUsers only guards existing members).
export const AddSecretSantaUsersInputSchema = z.object({
  attendeeIds: z
    .array(AttendeeIdSchema)
    .min(1)
    .transform(ids => [...new Set(ids)]),
}) satisfies z.ZodType<AddSecretSantaUsersInput>;

export const UpdateSecretSantaUserInputSchema = z.object({
  exclusions: z.array(SecretSantaUserIdSchema).transform(ids => [...new Set(ids)]),
}) satisfies z.ZodType<UpdateSecretSantaUserInput>;
