import { DateTime } from 'luxon';
import { z } from 'zod';

import { SignupSource } from '../../gql';

export const SOURCE_DETAIL_MAX = 200;

/** Everything is optional, but what is given must be right. */
export const welcomeProfileSchema = z
  .object({
    birthday: z
      .string()
      .refine(value => value === '' || value <= (DateTime.now().toISODate() ?? ''), 'Cette date est à venir'),
    source: z.enum(SignupSource).nullable(),
    detail: z.string().trim().max(SOURCE_DETAIL_MAX, `${SOURCE_DETAIL_MAX} caractères maximum`),
  })
  .superRefine(({ source, detail }, context) => {
    if (source === SignupSource.Other && detail === '') {
      context.addIssue({ code: 'custom', path: ['detail'], message: 'Dites-nous en un mot comment' });
    }
  });

export type WelcomeProfileForm = z.infer<typeof welcomeProfileSchema>;
