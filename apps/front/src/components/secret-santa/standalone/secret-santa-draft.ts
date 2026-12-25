import { DateTime } from 'luxon';
import { z } from 'zod';

import { DraftService } from '../../../core/services/draft.service';
import { zodRequiredString } from '../../../utils/validation';
import { budgetSchema, toBudget } from '../budget';

/** Same limit as the invitations to an event, checked by the API. */
export const MAX_PARTICIPANTS = 100;

const participantSchema = z
  .object({
    name: z.string().trim().max(100, '100 caractères maximum'),
    email: z.string().trim().toLowerCase(),
  })
  .superRefine(({ name, email }, context) => {
    // An empty row is only a row not filled yet
    if (!name && !email) return;
    if (!z.email().max(200).safeParse(email).success) {
      context.addIssue({ code: 'custom', path: ['email'], message: email ? 'Email invalide' : 'Email manquant' });
    }
  });

export const secretSantaFormSchema = z.object({
  title: zodRequiredString().max(100, '100 caractères maximum'),
  eventDate: z.string().refine(date => date >= today(), 'Choisissez une date à venir'),
  budget: budgetSchema,
  description: z.string().trim().max(2000, '2000 caractères maximum'),
  organizerParticipates: z.boolean(),
  participants: z.array(participantSchema).max(MAX_PARTICIPANTS),
});

export type SecretSantaForm = z.infer<typeof secretSantaFormSchema>;

export function today() {
  return DateTime.now().toISODate();
}

/** Christmas Eve, or the next one when it is over. */
export function nextChristmasEve(now = DateTime.now()) {
  const eve = DateTime.local(now.year, 12, 24);
  return (eve < now.startOf('day') ? eve.plus({ years: 1 }) : eve).toISODate() ?? '';
}

export const emptyParticipant = () => ({ name: '', email: '' });

export const emptySecretSantaForm = (): SecretSantaForm => {
  const eventDate = nextChristmasEve();

  return {
    title: `Secret Santa ${eventDate.slice(0, 4)}`,
    eventDate,
    budget: '',
    description: '',
    organizerParticipates: true,
    participants: [emptyParticipant(), emptyParticipant()],
  };
};

export const toSecretSantaInput = (form: SecretSantaForm) => ({
  title: form.title,
  eventDate: form.eventDate,
  description: form.description || undefined,
  budget: toBudget(form.budget),
  organizerParticipates: form.organizerParticipates,
  participants: toParticipants(form.participants),
});

export const toParticipants = (rows: SecretSantaForm['participants']) =>
  rows.filter(({ email }) => email).map(({ name, email }) => ({ email, name: name || undefined }));

/** Being typed: nothing is mandatory yet. */
const draftSchema = z.object({
  title: z.string(),
  eventDate: z.string(),
  budget: z.string(),
  description: z.string(),
  organizerParticipates: z.boolean(),
  participants: z.array(z.object({ name: z.string(), email: z.string() })),
});

export const secretSantaDrafts = new DraftService<SecretSantaForm>('secret-santa', draftSchema);
