import { z } from 'zod';

const MAX_BUDGET = 100_000;

const isBudget = (value: string) => /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= MAX_BUDGET;

/** As typed: a whole amount in euros, or nothing. */
export const budgetSchema = z
  .string()
  .refine(value => value === '' || isBudget(value), 'Un montant entier, sans centimes');

export const toBudget = (value: string) => (value ? Number(value) : undefined);
