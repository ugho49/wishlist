import type { ItemId } from '@wishlist/common';
import type { PublicItemFragment } from '../../../gql';

import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { CalendarDays, Gift } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';

import { isRejection, usePublicWishlistQuery, WishlistMode } from '../../../gql';
import { useIsSignedIn } from '../../../hooks/useIsSignedIn';
import { useResumeAfterSignIn } from '../../../hooks/useResumeAfterSignIn';
import { cn } from '../../../utils/cn';
import { MarkdownContent } from '../../common/MarkdownContent';
import { PublicPage } from '../../common/PublicPage';
import { SEO } from '../../SEO';
import { LinkNotFound } from '../../secret-santa/standalone/LinkNotFound';
import { PartnerNotice } from '../../shop/PartnerNotice';
import { Alert } from '../../ui/alert';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Skeleton } from '../../ui/feedback';
import { PublicItemCard } from './PublicItemCard';
import { sortPublicItems } from './public-wishlist-items';
import { ReserveSignUpDialog } from './ReserveSignUpDialog';
import { usePublicItemReservation } from './usePublicItemReservation';
import { OCCASIONS } from './wishlist-occasion';

const ITEMS_CLASSES = 'grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3';

const listFormatter = new Intl.ListFormat('fr', { type: 'conjunction' });

/** What the public link opens. Without an account, signing up brings back here with `reserve`, which reserves right away. */
export const PublicWishlistPage = ({ token }: { token: string }) => {
  const { reserve } = useSearch({ from: '/lists/$token' });
  const navigate = useNavigate();
  const isSignedIn = useIsSignedIn();
  const [askedItem, setAskedItem] = useState<PublicItemFragment>();
  const { setReservation, pendingItemId } = usePublicItemReservation(token);
  const { data, isLoading } = usePublicWishlistQuery({ token }, { select: d => d.publicWishlist });
  const wishlist = data && !isRejection(data) ? data : undefined;
  const isLoaded = wishlist !== undefined;

  useResumeAfterSignIn(reserve !== undefined && isLoaded, () => {
    if (reserve) void setReservation(reserve, true);
    void navigate({ to: '/lists/$token', params: { token }, replace: true });
  });

  // Sorted when the page opens only: reserving must not move the cards
  const order = useMemo(
    () => (isLoaded ? sortPublicItems(wishlist.items).map(item => item.id) : []),
    // biome-ignore lint/correctness/useExhaustiveDependencies: see above
    [isLoaded, token],
  );

  if (isLoading) {
    return (
      <PublicPage className="max-w-5xl">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Skeleton className="size-20 rounded-full" />
          <Skeleton className="h-8 w-60" />
          <Skeleton className="h-5 w-40" />
        </div>
        <div className={ITEMS_CLASSES}>
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
      </PublicPage>
    );
  }

  if (!wishlist) {
    return (
      <PublicPage>
        <LinkNotFound text="Cette liste n'est plus partagée. Demandez un nouveau lien à la personne qui vous l'a envoyé." />
      </PublicPage>
    );
  }

  const isManager = Boolean(wishlist.managedWishlistId);
  const isSurprise = wishlist.mode === WishlistMode.Surprise;
  const occasion = wishlist.occasion ? OCCASIONS[wishlist.occasion] : undefined;
  const OccasionIcon = occasion?.icon ?? Gift;
  const reservedCount = wishlist.items.filter(item => item.isReserved).length;
  const items = wishlist.items.toSorted((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const owners = listFormatter.format(wishlist.ownerNames);

  const reserveItem = (item: PublicItemFragment) => {
    if (isSignedIn) void setReservation(item.id as ItemId, true);
    else setAskedItem(item);
  };

  return (
    <PublicPage className="max-w-5xl">
      <SEO title={wishlist.title} description={`La liste de cadeaux de ${owners}.`} />

      {wishlist.managedWishlistId ? (
        <Alert
          severity="info"
          className="mb-6"
          title="Voici ce que voient vos proches"
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/wishlists/$wishlistId" params={{ wishlistId: wishlist.managedWishlistId }}>
                Gérer ma liste
              </Link>
            </Button>
          }
        >
          {wishlist.reservationsHidden
            ? 'Sauf les cadeaux déjà réservés, que nous vous cachons pour garder la surprise.'
            : null}
        </Alert>
      ) : null}

      <header className="mx-auto mb-8 flex max-w-xl animate-fade-in-up flex-col items-center gap-3 text-center">
        {wishlist.logoUrl ? (
          <img src={wishlist.logoUrl} alt="" className="size-24 rounded-full border object-cover shadow-soft" />
        ) : (
          <span
            className={cn(
              'flex size-20 items-center justify-center rounded-full',
              occasion?.tint ?? 'bg-secondary text-secondary-foreground',
            )}
          >
            <OccasionIcon className="size-9" />
          </span>
        )}
        <div>
          <h1 className="text-balance text-3xl leading-tight sm:text-4xl">{wishlist.title}</h1>
          <p className="mt-1 text-muted-foreground">La liste de {owners}</p>
        </div>
        {wishlist.occasionDate || occasion ? (
          <div className="flex flex-wrap justify-center gap-2">
            {occasion && wishlist.logoUrl ? (
              <Badge size="md" variant="secondary">
                <OccasionIcon />
                {occasion.label}
              </Badge>
            ) : null}
            {wishlist.occasionDate ? (
              <Badge size="md" variant="secondary">
                <CalendarDays />
                {DateTime.fromISO(wishlist.occasionDate).toLocaleString(DateTime.DATE_FULL)}
              </Badge>
            ) : null}
          </div>
        ) : null}
        {wishlist.description ? <MarkdownContent text={wishlist.description} className="leading-relaxed" /> : null}
      </header>

      {items.length > 0 ? (
        <>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-xl">
              {items.length} {items.length > 1 ? 'idées' : 'idée'}
            </h2>
            {reservedCount > 0 ? (
              <p className="text-muted-foreground text-sm">
                {reservedCount} déjà {reservedCount > 1 ? 'réservées' : 'réservée'}
              </p>
            ) : null}
          </div>
          {wishlist.reservationsHidden && !isManager ? (
            <p className="mb-4 text-muted-foreground text-sm">
              Cette liste est une surprise : ce qui est déjà réservé ne s'affiche qu'une fois connecté.{' '}
              <Link
                to="/login"
                search={{ redirectUrl: `/lists/${token}` }}
                className="font-medium text-primary hover:underline"
              >
                Me connecter
              </Link>
            </p>
          ) : null}
          <ul className={ITEMS_CLASSES}>
            {items.map(item => (
              <PublicItemCard
                key={item.id}
                item={item}
                canReserve={!isManager}
                loading={pendingItemId === item.id}
                onReserve={() => reserveItem(item)}
                onGiveBack={() => void setReservation(item.id as ItemId, false)}
              />
            ))}
          </ul>
          <PartnerNotice items={items} />
        </>
      ) : (
        <p className="rounded-2xl bg-muted px-4 py-8 text-center text-muted-foreground">
          La liste est encore vide, revenez bientôt.
        </p>
      )}

      {isManager ? null : (
        <p className="mt-10 text-center text-muted-foreground text-sm">
          Une occasion à fêter aussi ?{' '}
          <Link to="/lists/new" className="font-medium text-primary hover:underline">
            Créez votre liste gratuitement
          </Link>
        </p>
      )}

      <ReserveSignUpDialog
        item={askedItem}
        isSurprise={isSurprise}
        redirectUrl={`/lists/${token}?reserve=${askedItem?.id ?? ''}`}
        onClose={() => setAskedItem(undefined)}
      />
    </PublicPage>
  );
};
