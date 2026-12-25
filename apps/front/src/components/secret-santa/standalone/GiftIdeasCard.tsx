import type { EventId, UserId } from '@wishlist/common';
import type { StandaloneSecretSantaPageQuery } from '../../../gql';

import { Link } from '@tanstack/react-router';
import { ChevronRight, ListPlus } from 'lucide-react';

import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';

type SharedWishlist = Extract<StandaloneSecretSantaPageQuery['event'], { __typename: 'Event' }>['wishlists'][number];

type GiftIdeasCardProps = {
  eventId: EventId;
  wishlists: SharedWishlist[];
  currentUserId?: UserId;
};

/** The lists of the participants: where to pick an idea for the person one drew. */
export const GiftIdeasCard = ({ eventId, wishlists, currentUserId }: GiftIdeasCardProps) => {
  const hasOwnList = wishlists.some(({ owner }) => owner.id === currentUserId);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
      <div>
        <h2 className="text-lg">Idées cadeaux</h2>
        <p className="mt-0.5 text-muted-foreground text-sm">
          {hasOwnList
            ? 'Piochez dans les listes des participants.'
            : 'Ajoutez votre liste : la personne qui tirera votre nom saura quoi vous offrir.'}
        </p>
      </div>
      {wishlists.length > 0 ? (
        <ul className="-my-2 divide-y">
          {wishlists.map(({ id, title, logoUrl, owner }) => (
            <li key={id}>
              <Link
                to="/wishlists/$wishlistId"
                params={{ wishlistId: id }}
                className="-mx-2 flex min-h-15 items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Avatar src={logoUrl ?? owner.pictureUrl}>{owner.firstName[0]}</Avatar>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-sm">{title}</span>
                  <span className="block truncate text-muted-foreground text-xs">
                    {owner.firstName} {owner.lastName}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {hasOwnList ? null : (
        <Button asChild variant="secondary" className="self-start">
          <Link to="/wishlists/new" search={{ fromEvent: eventId }}>
            <ListPlus />
            Ajouter ma liste
          </Link>
        </Button>
      )}
    </section>
  );
};
