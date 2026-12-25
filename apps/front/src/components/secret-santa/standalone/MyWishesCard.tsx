import type { EventId, WishlistId } from '@wishlist/common';

import { Link } from '@tanstack/react-router';
import { ChevronRight, Plus } from 'lucide-react';

import { OPTIONAL_QUERY } from '../../../core/query-client';
import { useWishlistPageQuery } from '../../../gql';
import { ItemPicture } from '../../item/ItemPicture';
import { buttonVariants } from '../../ui/button';
import { Skeleton } from '../../ui/feedback';

/** Fits a row on the narrowest phones, with the count of the others. */
const MAX_PICTURES = 4;

type MyWishesCardProps = {
  eventId: EventId;
  wishlistId: WishlistId;
  started: boolean;
};

/** The way to the list of the current user, which is always there: its page is the one of any other list. */
export const MyWishesCard = ({ eventId, wishlistId, started }: MyWishesCardProps) => {
  // The query of the list page, which then opens at once
  const { data } = useWishlistPageQuery({ wishlistId }, { ...OPTIONAL_QUERY, select: d => d.wishlist });
  const items = data?.__typename === 'Wishlist' ? data.items : undefined;
  const pictures = items?.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, MAX_PICTURES) ?? [];
  const othersCount = (items?.length ?? 0) - pictures.length;

  return (
    <Link
      to="/wishlists/$wishlistId"
      params={{ wishlistId }}
      search={{ fromEvent: eventId }}
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lifted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 sm:p-5"
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg">
            Mes souhaits{' '}
            {items && items.length > 0 ? <span className="text-muted-foreground">{items.length}</span> : null}
          </h2>
          <p className="mt-0.5 text-muted-foreground text-sm">
            {started
              ? 'La personne qui a tiré votre nom y pioche une idée.'
              : 'La personne qui tirera votre nom y piochera une idée.'}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </div>

      {items ? null : <Skeleton className="h-16 rounded-xl" />}
      {items?.length === 0 ? (
        <span className={buttonVariants({ className: 'sm:self-start' })}>
          <Plus aria-hidden />
          Ajouter mes souhaits
        </span>
      ) : null}
      {pictures.length > 0 ? (
        <div aria-hidden className="flex gap-2">
          {pictures.map(({ id, pictureUrl }) => (
            <ItemPicture key={id} src={pictureUrl} className="size-16 rounded-xl border" />
          ))}
          {othersCount > 0 ? (
            <span className="flex size-16 items-center justify-center rounded-xl bg-muted font-medium text-muted-foreground text-sm">
              +{othersCount}
            </span>
          ) : null}
        </div>
      ) : null}
    </Link>
  );
};
