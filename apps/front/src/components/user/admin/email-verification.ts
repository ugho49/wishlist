import { DateTime } from 'luxon';

type EmailVerificationDates = {
  emailVerifiedAt?: string | null;
  createdAt: string;
};

/** Said next to « Dès l'inscription », which covers two cases that the API does not tell apart. */
export const VERIFIED_AT_SIGN_UP_HINT =
  'Aucun code demandé : inscription avec Google, ou compte créé avant la validation des emails';

/** Whether the user proved that the address is theirs, and since when: never a date when no proof was asked. */
export const emailVerificationOf = ({ emailVerifiedAt, createdAt }: EmailVerificationDates) => {
  if (!emailVerifiedAt) return { status: 'unverified' } as const;
  if (emailVerifiedAt === createdAt) return { status: 'verified-at-sign-up' } as const;
  return {
    status: 'verified',
    date: DateTime.fromISO(emailVerifiedAt).toLocaleString(DateTime.DATETIME_MED),
  } as const;
};
