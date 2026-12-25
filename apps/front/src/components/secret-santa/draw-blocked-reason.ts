import type { SecretSantaUserItem } from './secret-santa.types';

import { SecretSantaDrawService } from '@wishlist/common';

export const MIN_PARTICIPANTS = 2;

/** Why the draw can't be made yet, told to the organizer. */
export const drawBlockedReason = (users: SecretSantaUserItem[], { isPast }: { isPast: boolean }) => {
  if (isPast) return "La date de l'échange est passée : changez-la pour lancer le tirage.";
  if (users.length < MIN_PARTICIPANTS) {
    return `Ajoutez au moins ${MIN_PARTICIPANTS} participants pour pouvoir lancer le tirage.`;
  }
  const { isPossible, reason } = new SecretSantaDrawService(users).isDrawPossible();
  return isPossible ? undefined : reason;
};
