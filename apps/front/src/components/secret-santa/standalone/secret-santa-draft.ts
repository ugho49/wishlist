import { INPUT_LIMITS } from '@wishlist/common';
import { DateTime } from 'luxon';
import { z } from 'zod';

import { DraftService } from '../../../core/services/draft.service';
import { zodRequiredString, zodText } from '../../../utils/validation';
import { secretSantaSettingsSchema, toSettings } from '../secret-santa-settings';

const participantSchema = z
  .object({
    name: zodText(INPUT_LIMITS.title),
    email: z.string().trim().toLowerCase(),
  })
  .superRefine(({ name, email }, context) => {
    // An empty row is only a row not filled yet
    if (!name && !email) return;
    if (!z.email().max(INPUT_LIMITS.email).safeParse(email).success) {
      context.addIssue({ code: 'custom', path: ['email'], message: email ? 'Email invalide' : 'Email manquant' });
    }
  });

export const secretSantaFormSchema = z.object({
  title: zodRequiredString(INPUT_LIMITS.title),
  eventDate: z.string().refine(date => date >= today(), 'Choisissez une date à venir'),
  ...secretSantaSettingsSchema.shape,
  organizerParticipates: z.boolean(),
  participants: z.array(participantSchema).max(INPUT_LIMITS.invitedAttendees),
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
  ...toSettings(form),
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
