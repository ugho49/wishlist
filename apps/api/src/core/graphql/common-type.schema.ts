import z from 'zod';

import { type PaginationFilters } from '../../gql/generated-types';
import { isPastDay } from '../common/calendar-day';

export const PaginationFiltersSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
}) satisfies z.ZodType<PaginationFilters>;

export type PageFilters = z.output<typeof PaginationFiltersSchema>;

/** What is typed in a search field. Empty, nothing is searched. */
export const SearchCriteriaSchema = z
  .string()
  .trim()
  .refine(criteria => criteria.length !== 1, { message: 'criteria must have at least 2 characters' })
  .transform(criteria => criteria || undefined);

/** The date of something being planned: today or later. */
export const UpcomingDateSchema = z.iso
  .date({ message: 'eventDate must be in format YYYY-MM-DD', abort: true })
  .refine(date => !isPastDay(new Date(date)), { message: 'eventDate must not be in the past' });

/** The signed token of a link, as found in the address: one that was not signed here is simply not found. */
export const SignedLinkTokenSchema = z.string().max(200);

export const FlagSchema = z.boolean();
