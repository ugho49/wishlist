import type { EventId } from '@wishlist/common';
import type { EventWishlist } from './event.types';

import { useNavigate } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { FabAutoGrow } from '../common/FabAutoGrow';
import { EmptyListsState } from '../wishlist/EmptyListsState';
import { WishlistCardWithOwner } from '../wishlist/WishlistCardWithOwner';
import { WishlistCardWithOwnerSkeleton } from '../wishlist/WishlistCardWithOwnerSkeleton';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6'] as const;

const GRID_CLASSES = 'wishlists grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5 xl:grid-cols-3';

export type EventWishlistsProps = { loading: true } | { loading?: false; eventId: EventId; wishlists: EventWishlist[] };

export const EventWishlists = (props: EventWishlistsProps) => {
  const navigate = useNavigate();

  if (props.loading) {
    return (
      <div className={GRID_CLASSES} aria-busy>
        {SKELETON_KEYS.map(key => (
          <WishlistCardWithOwnerSkeleton key={key} />
        ))}
      </div>
    );
  }

  const { eventId, wishlists } = props;
  const handleAddList = () => navigate({ to: '/wishlists/new', search: { fromEvent: eventId } });

  if (wishlists.length === 0) {
    return (
      <EmptyListsState
        className="mt-8 md:mt-12"
        onAddListClick={() => handleAddList()}
        title="Aucune liste pour le moment"
        subtitle="Créez votre première liste de souhaits pour cet événement et partagez vos envies !"
      />
    );
  }

  return (
    <>
      <div className={GRID_CLASSES}>
        {[...wishlists]
          .sort((a, b) => a.title.localeCompare(b.title))
          .map(wishlist => (
            <WishlistCardWithOwner key={wishlist.id} wishlist={wishlist} eventId={eventId} />
          ))}
      </div>

      <FabAutoGrow label="Ajouter une liste" icon={<Plus />} onClick={() => handleAddList()} />
    </>
  );
};
