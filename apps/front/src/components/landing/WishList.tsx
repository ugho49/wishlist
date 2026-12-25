import type { Wish } from './landing-data';

import { Gift, Heart } from 'lucide-react';

const HEART_COUNT = 5;

const Hearts = ({ value }: { value: number }) => (
  <span className="flex shrink-0 gap-0.5" role="img" aria-label={`Envie ${value} sur ${HEART_COUNT}`}>
    {Array.from({ length: HEART_COUNT }, (_, index) => (
      <Heart
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed row of identical hearts
        key={index}
        aria-hidden
        className={index < value ? 'size-3.5 fill-primary text-primary' : 'size-3.5 text-input/50'}
      />
    ))}
  </span>
);

const Reservation = ({ taken }: { taken: boolean }) =>
  taken ? (
    <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary">
      <Gift aria-hidden className="size-4" />
      Réservé
    </span>
  ) : (
    <span className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
      Réserver
    </span>
  );

type WishListProps = {
  wishes: Wish[];
  /** `owner` never sees the reservations, exactly like in the app. */
  view: 'owner' | 'guest';
};

/** Picture of a wishlist: nothing in it is interactive. */
export const WishList = ({ wishes, view }: WishListProps) => (
  <ul className="divide-y">
    {wishes.map(wish => (
      <li key={wish.name} className="flex min-h-18 items-center gap-3 py-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-2xl leading-none select-none"
        >
          {wish.emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-foreground">{wish.name}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {view === 'guest' && wish.takers.length > 0 ? `Par ${wish.takers.join(' et ')}` : wish.details}
          </span>
        </span>
        {view === 'owner' ? <Hearts value={wish.hearts} /> : <Reservation taken={wish.takers.length > 0} />}
      </li>
    ))}
  </ul>
);
