import z from 'zod';

import { type PaginationFilters } from '../../gql/generated-types';
import { isPastDay } from '../common/calendar-day';

export const PaginationFiltersSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
}) satisfies z.ZodType<PaginationFilters>;

/** The date of something being planned: today or later. */
export const UpcomingDateSchema = z.iso
  .date({ message: 'eventDate must be in format YYYY-MM-DD', abort: true })
  .refine(date => !isPastDay(new Date(date)), { message: 'eventDate must not be in the past' });

export const FlagSchema = z.boolean();
