import type { WishlistId } from '@wishlist/common';
import type { WishlistItem } from '../../wishlist/wishlist.types';

import { FeatureFlags } from '@wishlist/common';
import { EyeOff, Plus } from 'lucide-react';
import { useState } from 'react';

import { useImportableItemsQuery, useWishlistPageQuery } from '../../../gql';
import { useFeatureFlag } from '../../../hooks/useFeatureFlag';
import { ImportItemsDialog } from '../../item/ImportItemsDialog';
import { ItemCard } from '../../item/ItemCard';
import { ItemFormDialog } from '../../item/ItemFormDialog';
import { Button } from '../../ui/button';
import { Skeleton } from '../../ui/feedback';
import { ImportItemsButton } from '../../wishlist/ImportItemsButton';
import { WishlistImageDialog } from '../../wishlist/WishlistImageDialog';

type MyWishesCardProps = {
  wishlistId: WishlistId;
  started: boolean;
};

/** The wishes of the current user, right in the Secret Santa: their list is always there, there is nothing to create. */
export const MyWishesCard = ({ wishlistId, started }: MyWishesCardProps) => {
  const importEnabled = useFeatureFlag(FeatureFlags.FRONTEND_WISHLIST_IMPORT_ITEMS_ENABLED);
  const { data } = useWishlistPageQuery({ wishlistId }, { select: d => d.wishlist });
  const { data: importableItems = [] } = useImportableItemsQuery(
    { wishlistId },
    {
      enabled: importEnabled,
      select: d => (d.importableItems.__typename === 'GetImportableItemsOutput' ? d.importableItems.items : []),
    },
  );
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [zoomed, setZoomed] = useState<WishlistItem>();
  const [zoomOpen, setZoomOpen] = useState(false);
  const wishlist = data?.__typename === 'Wishlist' ? data : undefined;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
      <div>
        <h2 className="text-lg">
          Mes souhaits{' '}
          {wishlist && wishlist.items.length > 0 ? (
            <span className="text-muted-foreground">{wishlist.items.length}</span>
          ) : null}
        </h2>
        <p className="mt-0.5 text-muted-foreground text-sm">
          {started
            ? 'La personne qui a tiré votre nom y pioche une idée.'
            : 'La personne qui tirera votre nom y piochera une idée.'}
        </p>
      </div>

      {wishlist ? null : <Skeleton className="h-32 rounded-2xl" />}
      {wishlist && wishlist.items.length > 0 ? (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {wishlist.items.map(item => (
              <li key={item.id} className="min-w-0">
                <ItemCard
                  wishlist={{
                    id: wishlist.id,
                    ownerId: wishlist.owner.id,
                    coOwnerId: wishlist.coOwner?.id,
                    mode: wishlist.mode,
                  }}
                  item={item}
                  onImageClick={() => {
                    setZoomed(item);
                    setZoomOpen(true);
                  }}
                />
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-2 text-muted-foreground text-xs">
            <EyeOff className="size-4 shrink-0" aria-hidden />
            Surprise : vous ne verrez pas ce qui est réservé.
          </p>
        </>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button disabled={!wishlist} onClick={() => setAdding(true)}>
          <Plus />
          Ajouter un souhait
        </Button>
        {importableItems.length > 0 ? (
          <ImportItemsButton onClick={() => setImporting(true)}>Reprendre d'anciens souhaits</ImportItemsButton>
        ) : null}
      </div>

      <ItemFormDialog
        mode="create"
        title="Ajouter un souhait"
        wishlistId={wishlistId}
        open={adding}
        handleClose={() => setAdding(false)}
      />
      {importableItems.length > 0 ? (
        <ImportItemsDialog
          open={importing}
          wishlistId={wishlistId}
          importableItems={importableItems}
          onClose={() => setImporting(false)}
          onComplete={() => setImporting(false)}
        />
      ) : null}
      <WishlistImageDialog item={zoomed} open={zoomOpen} onClose={() => setZoomOpen(false)} />
    </section>
  );
};
