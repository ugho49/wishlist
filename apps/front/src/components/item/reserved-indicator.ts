import type { ItemTakerDetails } from './ItemTakersDialog';

/**
 * A reserver hidden by a started Secret Santa (`isAnonymous` from the API): the reservation and its date stay visible,
 * not who made it, so that the reservations do not hint at who drew whom.
 */
export const ANONYMOUS_RESERVER_LABEL = 'Participant anonyme';

export type ReservedIndicatorContent = {
  label: string;
  /** The reservers shown as avatars next to the label. */
  avatarTakers: ItemTakerDetails[];
};

/**
 * Content of the "Réservé" badge of an item card. When some reservers are anonymous (Secret Santa), the badge counts
 * the reservations instead of showing their avatars: "Réservé ×2", with the avatars of the visible reservers only.
 */
export function reservedIndicatorContent(params: {
  takers: ItemTakerDetails[];
  hideReservedByEnabled: boolean;
}): ReservedIndicatorContent {
  const { takers, hideReservedByEnabled } = params;
  const hasAnonymousTaker = hideReservedByEnabled && takers.some(taker => taker.isAnonymous);

  if (!hasAnonymousTaker) return { label: 'Réservé', avatarTakers: takers };

  return {
    label: takers.length > 1 ? `Réservé ×${takers.length}` : 'Réservé',
    avatarTakers: takers.filter(taker => !taker.isAnonymous),
  };
}
