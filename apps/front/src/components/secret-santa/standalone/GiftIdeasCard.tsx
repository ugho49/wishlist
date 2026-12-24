import type { SecretSantaWishlist } from './secret-santa-wishlist';

import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';

import { Avatar } from '../../ui/avatar';
import { filledWishlists } from './secret-santa-wishlist';

type GiftIdeasCardProps = {
  /** The lists of the other participants. */
  wishlists: SecretSantaWishlist[];
};

/** The lists of the other participants: where to pick an idea for the person one drew. */
export const GiftIdeasCard = ({ wishlists }: GiftIdeasCardProps) => {
  const filled = filledWishlists(wishlists);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
      <div>
        <h2 className="text-lg">Idées cadeaux</h2>
        <p className="mt-0.5 text-muted-foreground text-sm">
          {filled.length > 0
            ? 'Piochez dans les souhaits des autres participants.'
            : 'Les souhaits des autres participants apparaîtront ici.'}
        </p>
      </div>
      {filled.length > 0 ? (
        <ul className="-my-2 divide-y">
          {filled.map(({ id, items, owner }) => (
            <li key={id}>
              <Link
                to="/wishlists/$wishlistId"
                params={{ wishlistId: id }}
                className="-mx-2 flex min-h-15 items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Avatar src={owner.pictureUrl}>{owner.firstName[0]}</Avatar>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-sm">
                    {owner.firstName} {owner.lastName}
                  </span>
                  <span className="block truncate text-muted-foreground text-xs">
                    {items.length} souhait{items.length > 1 ? 's' : ''}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
};
