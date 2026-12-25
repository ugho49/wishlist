import { INPUT_LIMITS } from '@wishlist/common';
import { z } from 'zod';

const tooLong = (max: number) => `${max} caractères maximum`;

/** The limits come from `INPUT_LIMITS`, those of the API. */
export const zodRequiredString = (max: number) =>
  z.string().trim().min(1, 'Ce champ ne peut pas être vide').max(max, tooLong(max));

/** May be left empty. */
export const zodText = (max: number) => z.string().trim().max(max, tooLong(max));

export const zodEmail = () => z.email('Email invalide').max(INPUT_LIMITS.email, tooLong(INPUT_LIMITS.email));

export const PASSWORD_HINT = `${INPUT_LIMITS.passwordMin} caractères minimum`;

export const zodNewPassword = () =>
  z
    .string()
    .min(INPUT_LIMITS.passwordMin, PASSWORD_HINT)
    .max(INPUT_LIMITS.passwordMax, tooLong(INPUT_LIMITS.passwordMax));

/** `?page=` of a paginated list: the first one when it is missing or makes no sense. */
export const pageSearchParam = () => z.number().int().min(1).optional().catch(1).default(1);

export const isValidEmail = (value: string): boolean => {
  if (value.trim() === '') {
    return false;
  }
  const emailRegexp =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return emailRegexp.test(value);
};
