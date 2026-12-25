import type { PublicItemFragment } from '../../../gql';

import { Check, ExternalLink, Gift } from 'lucide-react';

import { cn } from '../../../utils/cn';
import { isValidUrl } from '../../../utils/router.utils';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { shopName } from './public-wishlist-items';

export type PublicItemCardProps = {
  item: PublicItemFragment;
  /** False for the managers of the list. */
  canReserve: boolean;
  loading: boolean;
  onReserve: () => void;
  onGiveBack: () => void;
};

/** A row on a phone, a card on larger screens. */
export const PublicItemCard = ({ item, canReserve, loading, onReserve, onGiveBack }: PublicItemCardProps) => {
  const takenByOther = item.isReserved && !item.isReservedByMe;
  const shopUrl = item.url && isValidUrl(item.url) ? item.url : undefined;

  return (
    <li
      className={cn(
        'flex overflow-hidden rounded-2xl border bg-card shadow-soft sm:flex-col',
        item.isReservedByMe && 'border-primary ring-1 ring-primary',
      )}
    >
      <div
        className={cn(
          'relative flex w-28 shrink-0 items-center justify-center bg-secondary text-primary sm:aspect-4/3 sm:w-full',
          takenByOther && 'opacity-50 grayscale',
        )}
      >
        {item.pictureUrl ? (
          <img src={item.pictureUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
        ) : (
          <Gift className="size-9 opacity-60" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3.5">
        <h3
          className={cn(
            'line-clamp-2 font-semibold text-base leading-snug',
            takenByOther && 'font-medium text-muted-foreground',
          )}
        >
          {item.name}
        </h3>
        {item.description ? (
          <p className="line-clamp-3 text-muted-foreground text-sm leading-snug">{item.description}</p>
        ) : null}
        {/* The only link to a shop of the public pages */}
        {shopUrl && !takenByOther ? (
          <a
            href={shopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit max-w-full items-center gap-1.5 py-1 font-medium text-primary text-sm hover:underline"
          >
            <span className="truncate">Voir sur {shopName(shopUrl)}</span>
            <ExternalLink className="size-3.5 shrink-0" />
          </a>
        ) : null}

        <div className="mt-auto pt-1.5">
          {takenByOther ? <Badge>Déjà réservé</Badge> : null}
          {item.isReservedByMe ? (
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <Badge variant="primary">
                <Check />
                Vous l'offrez
              </Badge>
              <Button variant="ghost" size="sm" loading={loading} onClick={onGiveBack}>
                Annuler
              </Button>
            </div>
          ) : null}
          {canReserve && !item.isReserved ? (
            <Button variant="secondary" size="sm" fullWidth loading={loading} onClick={onReserve}>
              <Gift />
              Je l'offre
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  );
};
