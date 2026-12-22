import type { ReactNode } from 'react';
import type { PublicWish, Wish } from './landing-data';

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

const Taken = ({ children }: { children: ReactNode }) => (
  <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary">
    <Gift aria-hidden className="size-4" />
    {children}
  </span>
);

const ButtonPicture = ({ children }: { children: ReactNode }) => (
  <span className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
    {children}
  </span>
);

/** Pictures of wishlists: nothing in them is interactive. */
const WishRow = ({ emoji, name, details, aside }: Pick<Wish, 'emoji' | 'name' | 'details'> & { aside: ReactNode }) => (
  <li className="flex min-h-18 items-center gap-3 py-3">
    <span
      aria-hidden
      className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-2xl leading-none select-none"
    >
      {emoji}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block font-medium text-foreground">{name}</span>
      <span className="block truncate text-sm text-muted-foreground">{details}</span>
    </span>
    {aside}
  </li>
);

type WishListProps = {
  wishes: Wish[];
  /** `owner` never sees the reservations, exactly like in the app. */
  view: 'owner' | 'guest';
};

/** A list shared in an event: the relatives see who offers what. */
export const WishList = ({ wishes, view }: WishListProps) => (
  <ul className="divide-y">
    {wishes.map(({ takers, hearts, ...wish }) => {
      if (view === 'owner') return <WishRow key={wish.name} {...wish} aside={<Hearts value={hearts} />} />;
      if (takers.length === 0) {
        return <WishRow key={wish.name} {...wish} aside={<ButtonPicture>Réserver</ButtonPicture>} />;
      }
      return (
        <WishRow key={wish.name} {...wish} details={`Par ${takers.join(' et ')}`} aside={<Taken>Réservé</Taken>} />
      );
    })}
  </ul>
);

/** A list shared by link, as its guests see it. */
export const PublicWishList = ({ wishes }: { wishes: PublicWish[] }) => (
  <ul className="divide-y">
    {wishes.map(({ taken, ...wish }) => (
      <WishRow
        key={wish.name}
        {...wish}
        aside={taken ? <Taken>Déjà réservé</Taken> : <ButtonPicture>Je l'offre</ButtonPicture>}
      />
    ))}
  </ul>
);
