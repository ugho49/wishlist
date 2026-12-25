import { INPUT_LIMITS } from '@wishlist/common';
import { z } from 'zod';

import { zodText } from '../../utils/validation';
import { budgetSchema, toBudget } from './budget';

export type SecretSantaSettings = {
  budget?: number;
  description?: string;
};

/** As typed, both optional. */
export const secretSantaSettingsSchema = z.object({
  budget: budgetSchema,
  description: zodText(INPUT_LIMITS.description),
});

export type SecretSantaSettingsForm = z.infer<typeof secretSantaSettingsSchema>;

export const toSettings = ({ budget, description }: SecretSantaSettingsForm): SecretSantaSettings => ({
  budget: toBudget(budget),
  description: description || undefined,
});

export const toSettingsForm = ({
  budget,
  description,
}: {
  budget?: number | null;
  description?: string | null;
}): SecretSantaSettingsForm => ({
  budget: budget ? String(budget) : '',
  description: description ?? '',
});
