import type { ReservedItem } from './reserved-items-purchase';

import { ExternalLink } from 'lucide-react';
import { DateTime } from 'luxon';
import { useState } from 'react';

import { cn } from '../../utils/cn';
import { ShopLink } from '../shop/ShopLink';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/choice';
import { Skeleton } from '../ui/feedback';
import { ItemPicture } from './ItemPicture';
import { ReservedItemDetailsDialog } from './ReservedItemDetailsDialog';
import { isPurchased } from './reserved-items-purchase';

const ROW = 'flex items-center gap-1 px-1.5 py-1 sm:px-3';
const ROW_CONTENT = 'flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left sm:gap-4';
const PICTURE = 'size-16 rounded-xl';
const META = 'truncate text-muted-foreground text-xs sm:text-sm';

export type ReservedItemRowProps = {
  item: ReservedItem;
  onPurchasedChange: (purchased: boolean) => void;
};

const formatDay = (isoDate: string) => DateTime.fromISO(isoDate).toLocaleString(DateTime.DATE_MED);

export const ReservedItemRow = ({ item, onPurchasedChange }: ReservedItemRowProps) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const purchased = isPurchased(item);
  const status = item.purchasedAt
    ? `Acheté le ${formatDay(item.purchasedAt)}`
    : `Réservé le ${formatDay(item.takenAt)}`;
  const events = item.events.map(event => event.title).join(', ');

  return (
    <li className={ROW}>
      {/* biome-ignore lint/a11y/noLabelWithoutControl: a larger tap target around the checkbox */}
      <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <Checkbox
          checked={purchased}
          onCheckedChange={checked => onPurchasedChange(checked === true)}
          aria-label={`${item.name} acheté`}
        />
      </label>
      <button
        type="button"
        onClick={() => setDetailsOpen(true)}
        className={cn(
          ROW_CONTENT,
          'transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
        )}
      >
        <ItemPicture
          src={item.pictureUrl}
          className={PICTURE}
          imageClassName={cn('transition-opacity', purchased && 'opacity-50')}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn('truncate font-medium', purchased && 'text-muted-foreground line-through')}>
            {item.name}
          </span>
          <span className={META}>
            Pour {[item.ownerFirstName, item.ownerLastName].filter(Boolean).join(' ')} · {item.wishlistTitle}
          </span>
          <span className={META}>
            {status}
            {events ? ` · ${events}` : ''}
          </span>
        </span>
      </button>
      {item.url && (
        <Button asChild variant="ghost" size="icon">
          <ShopLink url={item.url} aria-label={`Ouvrir ${item.name}`}>
            <ExternalLink />
          </ShopLink>
        </Button>
      )}
      <ReservedItemDetailsDialog
        item={detailsOpen ? item : undefined}
        onClose={() => setDetailsOpen(false)}
        onPurchasedChange={onPurchasedChange}
      />
    </li>
  );
};

export const ReservedItemRowSkeleton = () => (
  <li aria-hidden className={ROW}>
    <Skeleton className="mx-3 size-5 rounded-md" />
    <div className={ROW_CONTENT}>
      <Skeleton className={PICTURE} />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  </li>
);
