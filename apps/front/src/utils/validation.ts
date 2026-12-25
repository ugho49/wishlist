import { z } from 'zod';

export const zodRequiredString = () => z.string().trim().min(1, 'Ce champ ne peut pas être vide');

/** `?page=` of a paginated list: the first one when it is missing or makes no sense. */
export const pageSearchParam = () => z.number().int().min(1).optional().catch(1).default(1);
