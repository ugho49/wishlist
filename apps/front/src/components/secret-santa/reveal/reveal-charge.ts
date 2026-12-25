/** How long to hold the bauble before it opens. */
const HOLD_SECONDS = 1.7;
/** Letting go loses the charge faster than it came, without falling back to nothing at once. */
const RELEASE_SECONDS = 1.1;
/** « Révéler d'un coup » and the keyboard: same show, shorter wait. */
const AUTO_SECONDS = 0.9;

export type ChargeInput = {
  /** 0 to 1. */
  charge: number;
  holding: boolean;
  /** Goes to the end by itself, held or not. */
  auto: boolean;
  /** Seconds since the last frame. */
  elapsed: number;
};

/** The charge of the bauble at the next frame. It opens at 1. */
export const nextCharge = ({ charge, holding, auto, elapsed }: ChargeInput) => {
  if (auto) return Math.min(1, charge + elapsed / AUTO_SECONDS);
  if (holding) return Math.min(1, charge + elapsed / HOLD_SECONDS);
  return Math.max(0, charge - elapsed / RELEASE_SECONDS);
};
