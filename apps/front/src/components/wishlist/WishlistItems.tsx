import type { DetailedWishlist, WishlistItem } from './wishlist.types';

import { useNavigate, useSearch } from '@tanstack/react-router';
import { FeatureFlags } from '@wishlist/common';
import { ListX } from 'lucide-react';
import { useMemo, useState } from 'react';

import { WishlistMode } from '../../gql';
import { useCurrentUserId } from '../../hooks/useCurrentUserId';
import { useFeatureFlag } from '../../hooks/useFeatureFlag';
import { EmptyState } from '../common/EmptyState';
import { AddItemCard } from '../item/AddItemCard';
import { ItemCard } from '../item/ItemCard';
import { ItemCardSkeleton } from '../item/ItemCardSkeleton';
import { ItemFormDialog } from '../item/ItemFormDialog';
import { Button } from '../ui/button';
import { EmptyItemsState } from './EmptyItemsState';
import { SecretSantaReservationsBanner } from './SecretSantaReservationsBanner';
import { SharedReservationIntro } from './SharedReservationIntro';
import { findListSecretSanta } from './secret-santa-list';
import { applyFilter, applySort, filterLabel } from './WishlistFilterAndSortItems';
import { WishlistImageDialog } from './WishlistImageDialog';
import { FilterType } from './wishlist-items-view';
import { canEditWishlist } from './wishlist-permissions';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'] as const;

export type WishlistTabItemsProps =
  | { loading: true }
  | { loading?: false; wishlist: DetailedWishlist; hasImportableItems: boolean; onImportItems: () => void };

const GRID = 'grid grid-cols-2 gap-3 sm:gap-4 md:gap-5 lg:grid-cols-3 xl:grid-cols-4';

export const WishlistItems = (props: WishlistTabItemsProps) => {
  if (props.loading) {
    return (
      <div className={GRID} aria-busy>
        {SKELETON_KEYS.map(key => (
          <ItemCardSkeleton key={key} />
        ))}
      </div>
    );
  }

  return <WishlistItemsLoaded {...props} />;
};

const WishlistItemsLoaded = ({
  wishlist,
  hasImportableItems,
  onImportItems,
}: {
  wishlist: DetailedWishlist;
  hasImportableItems: boolean;
  onImportItems: () => void;
}) => {
  const currentUserId = useCurrentUserId();
  const { sort, filter } = useSearch({
    from: '/_authenticated/_with-layout/wishlists/$wishlistId/',
  });
  const navigate = useNavigate({ from: '/wishlists/$wishlistId/' });
  const removeFilter = () => void navigate({ search: prev => ({ ...prev, filter: FilterType.NONE }), replace: true });
  const nbOfItems = useMemo(() => wishlist.items.length, [wishlist.items]);
  const ownerOrCoOwnerOfTheList = canEditWishlist(wishlist, currentUserId);
  const canReserveItems = !ownerOrCoOwnerOfTheList || wishlist.mode === WishlistMode.Shared;
  const [currentItem, setCurrentItem] = useState<WishlistItem>();
  const [openImageDialog, setOpenImageDialog] = useState(false);
  const [openItemFormDialog, setOpenItemFormDialog] = useState(false);
  const hideReservedByEnabled = useFeatureFlag(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);
  const hasAnonymousReservations = useMemo(
    () => hideReservedByEnabled && wishlist.items.some(item => item.takers.some(taker => taker.isAnonymous)),
    [hideReservedByEnabled, wishlist.items],
  );

  // Apply filter and sort to items
  const itemsFilteredAndSorted = useMemo(
    () => wishlist.items.filter(item => applyFilter(item, filter)).sort((a, b) => applySort(a, b, sort)),
    [wishlist.items, filter, sort],
  );

  const addItemLabel = ownerOrCoOwnerOfTheList ? 'Ajouter un souhait' : 'Suggérer un souhait';
  // First on their own list, where they come to add. Last on someone else's, once they have seen what is there
  const addItemCard = (
    <li>
      <AddItemCard label={addItemLabel} onClick={() => setOpenItemFormDialog(true)} />
    </li>
  );

  return (
    <>
      {nbOfItems > 0 && (
        <>
          {/* On the public page, a gift is reserved by one person */}
          {canReserveItems && !wishlist.isPublic && <SharedReservationIntro />}
          {hasAnonymousReservations ? <SecretSantaReservationsBanner /> : null}
          <p role="status" className="mb-3 text-muted-foreground text-sm empty:hidden">
            {filter === FilterType.NONE
              ? null
              : `${filterLabel(filter)} : ${itemsFilteredAndSorted.length} sur ${nbOfItems}`}
          </p>
          {itemsFilteredAndSorted.length === 0 ? (
            <EmptyState
              className="mt-8"
              title="Aucun souhait avec ce filtre"
              actions={
                <Button variant="outline" onClick={removeFilter}>
                  <ListX />
                  Retirer le filtre
                </Button>
              }
            />
          ) : (
            <ul className={GRID}>
              {ownerOrCoOwnerOfTheList ? addItemCard : null}
              {itemsFilteredAndSorted.map(item => (
                <li key={item.id}>
                  <ItemCard
                    wishlist={wishlist}
                    item={item}
                    onImageClick={() => {
                      setCurrentItem(item);
                      setOpenImageDialog(true);
                    }}
                  />
                </li>
              ))}
              {ownerOrCoOwnerOfTheList ? null : addItemCard}
            </ul>
          )}
        </>
      )}

      {nbOfItems === 0 && (
        <EmptyItemsState
          onAddItem={() => setOpenItemFormDialog(true)}
          isOwner={ownerOrCoOwnerOfTheList}
          forSecretSanta={findListSecretSanta(wishlist.events) !== undefined}
          hasImportableItems={hasImportableItems}
          onImportItems={onImportItems}
        />
      )}

      <ItemFormDialog
        mode="create"
        title={addItemLabel}
        wishlistId={wishlist.id}
        open={openItemFormDialog}
        handleClose={() => setOpenItemFormDialog(false)}
      />

      <WishlistImageDialog item={currentItem} open={openImageDialog} onClose={() => setOpenImageDialog(false)} />
    </>
  );
};
