import type { RootState } from '../../core/store';
import type { DetailedWishlist, WishlistItem } from './wishlist.types';

import { useNavigate, useSearch } from '@tanstack/react-router';
import { FeatureFlags } from '@wishlist/common';
import { ListX, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { WishlistMode } from '../../gql';
import { useFeatureFlag } from '../../hooks/useFeatureFlag';
import { EmptyState } from '../common/EmptyState';
import { FabAutoGrow } from '../common/FabAutoGrow';
import { ItemCard } from '../item/ItemCard';
import { ItemCardSkeleton } from '../item/ItemCardSkeleton';
import { ItemFormDialog } from '../item/ItemFormDialog';
import { Button } from '../ui/button';
import { EmptyItemsState } from './EmptyItemsState';
import { SecretSantaReservationsBanner } from './SecretSantaReservationsBanner';
import { SharedReservationIntro } from './SharedReservationIntro';
import { findListSecretSanta } from './secret-santa-list';
import { applyFilter, applySort, FilterType, filterLabel } from './WishlistFilterAndSortItems';
import { WishlistImageDialog } from './WishlistImageDialog';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'] as const;

export type WishlistTabItemsProps =
  | { loading: true }
  | { loading?: false; wishlist: DetailedWishlist; hasImportableItems: boolean; onImportItems: () => void };

const GRID = 'grid grid-cols-2 gap-3 sm:gap-4 md:gap-5 lg:grid-cols-3 xl:grid-cols-4';

const mapState = (state: RootState) => state.auth.user?.id;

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
  const currentUserId = useSelector(mapState);
  const { sort, filter } = useSearch({
    from: '/_authenticated/_with-layout/wishlists/$wishlistId/',
  });
  const navigate = useNavigate({ from: '/wishlists/$wishlistId/' });
  const removeFilter = () => void navigate({ search: prev => ({ ...prev, filter: FilterType.NONE }), replace: true });
  const nbOfItems = useMemo(() => wishlist.items.length, [wishlist.items]);
  const ownerOrCoOwnerOfTheList = currentUserId === wishlist.owner.id || wishlist.coOwner?.id === currentUserId;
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
          {itemsFilteredAndSorted.length === 0 && (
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
          )}
          <div className={GRID}>
            {itemsFilteredAndSorted.map(item => (
              <ItemCard
                key={item.id}
                wishlist={{
                  id: wishlist.id,
                  ownerId: wishlist.owner.id,
                  coOwnerId: wishlist.coOwner?.id,
                  mode: wishlist.mode,
                }}
                item={item}
                onImageClick={() => {
                  setCurrentItem(item);
                  setOpenImageDialog(true);
                }}
              />
            ))}
          </div>

          <FabAutoGrow
            label={ownerOrCoOwnerOfTheList ? 'Ajouter un souhait' : 'Suggérer un souhait'}
            icon={<Plus />}
            onClick={() => setOpenItemFormDialog(true)}
          />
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
        title={ownerOrCoOwnerOfTheList ? 'Ajouter un souhait' : 'Suggérer un souhait'}
        wishlistId={wishlist.id}
        open={openItemFormDialog}
        handleClose={() => setOpenItemFormDialog(false)}
      />

      <WishlistImageDialog item={currentItem} open={openImageDialog} onClose={() => setOpenImageDialog(false)} />
    </>
  );
};
