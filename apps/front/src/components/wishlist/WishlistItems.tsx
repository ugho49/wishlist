import type { RootState } from '../../core/store';
import type { DetailedWishlist, WishlistItem } from './wishlist.types';

import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Box, Fade, Grid, IconButton, Modal, Stack, useMediaQuery, useTheme } from '@mui/material';
import { useSearch } from '@tanstack/react-router';
import { FeatureFlags } from '@wishlist/common';
import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { WishlistMode } from '../../gql';
import { useFeatureFlag } from '../../hooks/useFeatureFlag';
import { FabAutoGrow } from '../common/FabAutoGrow';
import { ItemCard } from '../item/ItemCard';
import { ItemCardSkeleton } from '../item/ItemCardSkeleton';
import { ItemFormDialog } from '../item/ItemFormDialog';
import { EmptyItemsState } from './EmptyItemsState';
import { SecretSantaReservationsBanner } from './SecretSantaReservationsBanner';
import { SharedReservationIntro } from './SharedReservationIntro';
import { applyFilter, applySort } from './WishlistFilterAndSortItems';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'] as const;

export type WishlistTabItemsProps =
  | { loading: true }
  | { loading?: false; wishlist: DetailedWishlist; hasImportableItems: boolean; onImportItems: () => void };

// Image modal component
const ImageModal = ({
  imageUrl,
  itemUrl,
  open,
  onClose,
}: {
  imageUrl?: string;
  itemUrl?: string;
  open: boolean;
  onClose: () => void;
}) => {
  const theme = useTheme();
  const smallScreen = useMediaQuery(theme.breakpoints.only('xs'));

  return (
    <Modal open={open} onClose={onClose} autoFocus={false} disableAutoFocus>
      <Fade in={open}>
        <Stack
          sx={{
            alignItems: 'center',
            gap: 2,
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <Box
            sx={{
              bgcolor: 'background.paper',
              boxShadow: 24,
              borderRadius: '16px',
              overflow: 'hidden',
            }}
          >
            <img
              onClick={onClose}
              src={imageUrl}
              alt="item"
              style={{
                maxWidth: smallScreen ? '80vw' : '60vw',
                maxHeight: smallScreen ? '80vh' : '60vh',
                cursor: 'pointer',
              }}
            />
          </Box>

          <Stack
            direction="row"
            sx={{
              gap: 2,
            }}
          >
            <IconButton
              aria-label="close"
              size="large"
              onClick={onClose}
              sx={{
                bgcolor: 'background.paper',
                boxShadow: 24,
                borderRadius: '50%',
                ':hover': {
                  bgcolor: theme.palette.grey[200],
                },
              }}
            >
              <CloseIcon />
            </IconButton>
            {itemUrl && (
              <IconButton
                aria-label="open link"
                href={itemUrl}
                target="_blank"
                rel="noopener noreferrer"
                size="large"
                sx={{
                  bgcolor: 'background.paper',
                  boxShadow: 24,
                  borderRadius: '50%',
                  ':hover': {
                    bgcolor: theme.palette.grey[200],
                  },
                }}
              >
                <OpenInNewIcon />
              </IconButton>
            )}
          </Stack>
        </Stack>
      </Fade>
    </Modal>
  );
};

const mapState = (state: RootState) => state.auth.user?.id;

export const WishlistItems = (props: WishlistTabItemsProps) => {
  if (props.loading) {
    return (
      <Box className="items">
        <Grid container spacing={3} aria-busy>
          {SKELETON_KEYS.map(key => (
            <Grid key={key} size={{ xs: 12, sm: 6, lg: 4, xl: 3 }}>
              <ItemCardSkeleton />
            </Grid>
          ))}
        </Grid>
      </Box>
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
  const nbOfItems = useMemo(() => wishlist.items.length, [wishlist.items]);
  const ownerOrCoOwnerOfTheList = currentUserId === wishlist.owner.id || wishlist.coOwner?.id === currentUserId;
  const canReserveItems = !ownerOrCoOwnerOfTheList || wishlist.mode === WishlistMode.Shared;
  const [currentItem, setCurrentItem] = useState<WishlistItem | null>(null);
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
    <Box className="items">
      {nbOfItems > 0 && (
        <>
          {/* On the public page, a gift is reserved by one person */}
          {canReserveItems && !wishlist.isPublic && <SharedReservationIntro />}
          {hasAnonymousReservations ? <SecretSantaReservationsBanner /> : null}
          <Grid container spacing={3}>
            {itemsFilteredAndSorted.map(item => (
              <Grid key={item.id} size={{ xs: 12, sm: 6, lg: 4, xl: 3 }}>
                <ItemCard
                  wishlist={{
                    id: wishlist.id,
                    ownerId: wishlist.owner.id,
                    coOwnerId: wishlist.coOwner?.id,
                    mode: wishlist.mode,
                  }}
                  item={item}
                  onImageClick={() => setCurrentItem(item)}
                />
              </Grid>
            ))}
          </Grid>

          <FabAutoGrow
            label={ownerOrCoOwnerOfTheList ? 'Ajouter un souhait' : 'Suggérer un souhait'}
            icon={<AddIcon />}
            color="primary"
            onClick={() => setOpenItemFormDialog(true)}
          />
        </>
      )}

      {nbOfItems === 0 && (
        <EmptyItemsState
          onAddItem={() => setOpenItemFormDialog(true)}
          isOwner={ownerOrCoOwnerOfTheList}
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

      {/* Image modal */}
      <ImageModal
        imageUrl={currentItem?.pictureUrl ?? undefined}
        itemUrl={currentItem?.url ?? undefined}
        open={!!currentItem}
        onClose={() => setCurrentItem(null)}
      />
    </Box>
  );
};
