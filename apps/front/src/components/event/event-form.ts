import type { UpdateEventInput } from '../../gql';

import { INPUT_LIMITS } from '@wishlist/common';
import { DateTime } from 'luxon';
import { z } from 'zod';

import { zodRequiredString, zodText } from '../../utils/validation';

/** What describes an event, the same when it is created, edited, or edited by an admin. */
export const eventFormSchema = z.object({
  icon: z.string().optional(),
  title: zodRequiredString(INPUT_LIMITS.title),
  description: zodText(INPUT_LIMITS.description),
  eventDate: z
    .custom<DateTime>()
    .nullable()
    .refine(date => date !== null, "La date de l'évènement est requise"),
});

export type EventFormInput = z.input<typeof eventFormSchema>;
export type EventForm = z.output<typeof eventFormSchema>;

export const emptyEventForm = (): EventFormInput => ({
  icon: undefined,
  title: '',
  description: '',
  eventDate: null,
});

type SavedEvent = {
  icon?: string | null;
  title: string;
  description?: string | null;
  eventDate: string;
};

export const toEventForm = (event: SavedEvent): EventFormInput => ({
  icon: event.icon ?? undefined,
  title: event.title,
  description: event.description ?? '',
  eventDate: DateTime.fromISO(event.eventDate),
});

/** `eventDate` is there once the form is valid. */
export const toEventInput = (form: EventForm): UpdateEventInput => ({
  icon: form.icon,
  title: form.title,
  description: form.description || undefined,
  eventDate: form.eventDate!.toISODate()!,
});
