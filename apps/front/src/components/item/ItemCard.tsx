import type { WishlistPageQuery } from '../../gql';
import type { DetailedWishlist, WishlistItem } from '../wishlist/wishlist.types';
import type { ManagedWishlist } from '../wishlist/wishlist-permissions';

import { useQueryClient } from '@tanstack/react-query';
import { EllipsisVertical, Gift, Lightbulb, Pencil, Trash2, Undo2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';

import { useDeleteItemMutation, useToggleItemMutation, useWishlistPageQuery, WishlistMode } from '../../gql';
import { useSettle, useToast } from '../../hooks';
import { useCurrentUserId } from '../../hooks/useCurrentUserId';
import { useHasOpened } from '../../hooks/useHasOpened';
import { cn } from '../../utils/cn';
import { ConfirmMenuItem } from '../common/ConfirmMenuItem';
import { Rating } from '../common/Rating';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { canEditWishlist } from '../wishlist/wishlist-permissions';
import { AnonymousReserverAvatar } from './AnonymousReserver';
import { ItemFormDialog } from './ItemFormDialog';
import { ItemPicture } from './ItemPicture';
import { type ItemTakerDetails, ItemTakersDialog } from './ItemTakersDialog';
import {
  ActionsContainer,
  ItemCardStyled,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemImageContainer,
  ItemTitle,
  RatingBubbleStyled,
  ReservedAvatarGroup,
  ReservedButton,
  ReservedIndicator,
  SuggestedBadge,
} from './item-card-parts';

export type ItemCardProps = {
  wishlist: Pick<DetailedWishlist, 'id' | 'mode'> & ManagedWishlist;
  item: WishlistItem;
  onImageClick?: () => void;
};

const toTakers = (takers: WishlistItem['takers']): ItemTakerDetails[] =>
  takers.map(taker => ({
    id: taker.user?.id ?? null,
    firstName: taker.user?.firstName,
    lastName: taker.user?.lastName,
    pictureUrl: taker.user?.pictureUrl,
    takenAt: taker.takenAt,
    isAnonymous: taker.isAnonymous,
  }));

const getReservedBy = (isTaken: boolean, isReservedByCurrentUser: boolean) => {
  if (isReservedByCurrentUser) return 'me';
  return isTaken ? 'other' : undefined;
};

export const ItemCard = ({ item, wishlist, onImageClick }: ItemCardProps) => {
  const currentUserId = useCurrentUserId();
  const { addToast } = useToast();
  const settle = useSettle();
  const queryClient = useQueryClient();
  const [takersDialogOpen, setTakersDialogOpen] = useState(false);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const mountTakersDialog = useHasOpened(takersDialogOpen);
  const mountFormDialog = useHasOpened(isDialogOpen);
  const wishlistQueryKey = useWishlistPageQuery.getKey({ wishlistId: wishlist.id });
  const takers = toTakers(item.takers);
  // The avatar group stacks the first avatar on top: a letter behind the Santa genie can't be read, the genie can
  const badgeTakers = [...takers.filter(taker => !taker.isAnonymous), ...takers.filter(taker => taker.isAnonymous)];

  const isTaken = takers.length > 0;
  const isOwnerOrCoOwner = canEditWishlist(wishlist, currentUserId);
  const canReserve = !isOwnerOrCoOwner || wishlist.mode === WishlistMode.Shared;
  const canEdit = (isOwnerOrCoOwner || item.isSuggested) && !isTaken;
  const isReservedByCurrentUser = takers.some(taker => taker.id === currentUserId);

  const { mutateAsync: deleteItemMutation, isPending: deleteItemPending } = useDeleteItemMutation();
  const deleteItem = async () => {
    const deleted = await settle(deleteItemMutation({ itemId: item.id }), {
      success: 'Le souhait à bien été supprimé',
    });
    if (!deleted) return;

    void queryClient.invalidateQueries({ queryKey: wishlistQueryKey });
  };

  const { mutateAsync: toggleItemMutation, isPending: toggleItemPending } = useToggleItemMutation();
  /** Right away in the cached list, so that the card never offers to reserve a gift the user just reserved. */
  const updateCachedTakers = (updatedTakers: WishlistItem['takers']) => {
    queryClient.setQueryData<WishlistPageQuery>(wishlistQueryKey, current =>
      current?.wishlist?.__typename === 'Wishlist'
        ? {
            wishlist: {
              ...current.wishlist,
              items: current.wishlist.items.map(cachedItem =>
                cachedItem.id === item.id ? { ...cachedItem, takers: updatedTakers } : cachedItem,
              ),
            },
          }
        : current,
    );
    // Also drops a refetch started before the reservation, whose answer would undo it on screen
    void queryClient.invalidateQueries({ queryKey: wishlistQueryKey });
  };

  const toggleItem = async () => {
    // What the button says, not the opposite of what the API holds: it may have changed in another tab
    const toggled = await settle(toggleItemMutation({ itemId: item.id, reserved: !isReservedByCurrentUser }));
    if (!toggled) return;

    const nextTakers = toTakers(toggled.takers);
    const action = nextTakers.some(taker => taker.id === currentUserId) ? 'check' : 'uncheck';
    updateCachedTakers(toggled.takers);

    if (action === 'check') {
      addToast({
        message:
          nextTakers.length > 1 ? (
            <span>
              Vous participez à la réservation de <b>{item.name}</b>
            </span>
          ) : (
            <span>
              Vous avez coché : <b>{item.name}</b>
            </span>
          ),
        variant: 'success',
      });
    } else if (nextTakers.length > 0) {
      addToast({
        message: (
          <span>
            Vous ne participez plus à la réservation de <b>{item.name}</b>
          </span>
        ),
        variant: 'info',
      });
    } else {
      addToast({
        message: (
          <span>
            Le souhait <b>{item.name}</b> est à nouveau disponible
          </span>
        ),
        variant: 'info',
      });
    }
  };

  const loading = useMemo(() => deleteItemPending || toggleItemPending, [deleteItemPending, toggleItemPending]);

  const picture = (
    <ItemPicture
      src={item.pictureUrl}
      alt={item.name}
      className="size-full"
      imageClassName={cn(
        'transition duration-300 group-hover/item:scale-[1.02]',
        isTaken && !isReservedByCurrentUser && 'opacity-60 saturate-50',
      )}
    />
  );

  return (
    <>
      <ItemCardStyled reservedBy={getReservedBy(isTaken, isReservedByCurrentUser)}>
        {item.isSuggested && !isTaken && (
          <SuggestedBadge>
            <Lightbulb aria-hidden />
            <span>
              Suggéré<span className="hidden @3xs:inline"> par un utilisateur</span>
            </span>
          </SuggestedBadge>
        )}

        {canEdit && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                aria-label={`Actions sur ${item.name}`}
                className="absolute top-2 right-2 z-2 size-10 rounded-full bg-card/90 p-0 text-foreground shadow-soft backdrop-blur-sm"
              >
                <EllipsisVertical className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setDialogOpen(true)}>
                <Pencil />
                Modifier
              </DropdownMenuItem>
              <ConfirmMenuItem
                destructive
                onClick={() => deleteItem()}
                confirmTitle="Supprimer le souhait"
                confirmText={
                  <span>
                    Êtes-vous sûr de vouloir supprimer le souhait <b>{item.name}</b> ?
                  </span>
                }
              >
                <Trash2 />
                Supprimer
              </ConfirmMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {isTaken && (
          <ReservedIndicator
            isReservedByMe={isReservedByCurrentUser}
            aria-haspopup="dialog"
            onClick={() => setTakersDialogOpen(true)}
          >
            <Gift aria-hidden />
            <span className="@max-[9.5rem]:sr-only">Réservé</span>
            <span className="sr-only"> : voir les réservations de {item.name}</span>
            <ReservedAvatarGroup max={3}>
              {badgeTakers.map(taker =>
                taker.isAnonymous ? (
                  <AnonymousReserverAvatar key={`anonymous-${taker.takenAt}`} />
                ) : (
                  <Avatar key={taker.id ?? `anonymous-${taker.takenAt}`} src={taker.pictureUrl}>
                    {taker.firstName?.toUpperCase()?.charAt(0)}
                  </Avatar>
                ),
              )}
            </ReservedAvatarGroup>
          </ReservedIndicator>
        )}

        <ItemImageContainer>
          {item.pictureUrl ? (
            <button
              type="button"
              aria-label={`Agrandir la photo de ${item.name}`}
              onClick={() => onImageClick?.()}
              className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
            >
              {picture}
            </button>
          ) : (
            picture
          )}
          {item.score ? (
            <RatingBubbleStyled className="pointer-events-none">
              <Rating value={item.score} size="small" readOnly />
            </RatingBubbleStyled>
          ) : null}
        </ItemImageContainer>

        <ItemContent>
          <ItemTitle>
            {item.url ? (
              // Its ::after covers the whole content: a tap anywhere there opens the shop
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-primary/30 underline-offset-4 transition-colors after:absolute after:inset-0 hover:text-primary hover:decoration-primary focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-ring"
              >
                {item.name}
              </a>
            ) : (
              item.name
            )}
          </ItemTitle>

          {item.description && <ItemDescription>{item.description}</ItemDescription>}
          <ItemFooter>Ajouté {DateTime.fromISO(item.createdAt).toRelative()}</ItemFooter>

          {canReserve && (
            <ActionsContainer>
              {isReservedByCurrentUser ? (
                <ReservedButton
                  variant="outline"
                  aria-label={`Libérer : ${item.name}`}
                  onClick={() => void toggleItem()}
                  loading={loading}
                >
                  <Undo2 />
                  Libérer
                </ReservedButton>
              ) : (
                <ReservedButton
                  variant={isTaken ? 'secondary' : 'primary'}
                  aria-label={`${isTaken ? 'Participer' : 'Réserver'} : ${item.name}`}
                  onClick={() => void toggleItem()}
                  loading={loading}
                >
                  <Gift />
                  {isTaken ? 'Participer' : 'Réserver'}
                </ReservedButton>
              )}
            </ActionsContainer>
          )}
        </ItemContent>
      </ItemCardStyled>

      {mountFormDialog && (
        <ItemFormDialog
          mode="edit"
          title="Modifier le souhait"
          item={item}
          wishlistId={wishlist.id}
          open={isDialogOpen}
          handleClose={() => setDialogOpen(false)}
        />
      )}

      {mountTakersDialog && (
        <ItemTakersDialog
          open={takersDialogOpen}
          handleClose={() => setTakersDialogOpen(false)}
          itemName={item.name}
          takers={takers}
        />
      )}
    </>
  );
};
