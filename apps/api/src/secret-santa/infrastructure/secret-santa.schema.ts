import type {
  AddSecretSantaUsersInput,
  CreateSecretSantaInput,
  CreateStandaloneSecretSantaInput,
  SecretSantaParticipantInput,
  UpdateSecretSantaInput,
  UpdateSecretSantaUserInput,
} from '../../gql/generated-types';

import { type AttendeeId, type EventId, type SecretSantaId, type SecretSantaUserId } from '@wishlist/common';
import z from 'zod';

import { MAX_INVITED_ATTENDEES } from '../../event/infrastructure/event.schema';

export const SecretSantaIdSchema = z.string().transform(val => val as SecretSantaId);
export const SecretSantaUserIdSchema = z.string().transform(val => val as SecretSantaUserId);
export const EventIdSchema = z.string().transform(val => val as EventId);
export const AttendeeIdSchema = z.string().transform(val => val as AttendeeId);

export const CreateSecretSantaInputSchema = z.object({
  eventId: EventIdSchema,
  description: z.string().optional(),
  budget: z.number().int().positive().optional(),
}) satisfies z.ZodType<CreateSecretSantaInput>;

const SecretSantaParticipantInputSchema = z.object({
  email: z.email().max(200).toLowerCase(),
  name: z.string().trim().max(100).optional(),
}) satisfies z.ZodType<SecretSantaParticipantInput>;

export const SecretSantaParticipantsSchema = z
  .array(SecretSantaParticipantInputSchema)
  .min(1)
  .max(MAX_INVITED_ATTENDEES);

export const CreateStandaloneSecretSantaInputSchema = z.object({
  title: z.string().trim().nonempty().max(100),
  eventDate: z.iso.date({ message: 'eventDate must be in format YYYY-MM-DD' }),
  description: z.string().max(2000).optional(),
  budget: z.number().int().positive().optional(),
  organizerParticipates: z.boolean().optional(),
  participants: z.array(SecretSantaParticipantInputSchema).max(MAX_INVITED_ATTENDEES),
}) satisfies z.ZodType<CreateStandaloneSecretSantaInput>;

/** The secret of a link, as found in the address: anything else than a known token is simply not found. */
export const LinkTokenSchema = z.string().max(40);

export const UpdateSecretSantaInputSchema = z.object({
  description: z.string().optional(),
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
