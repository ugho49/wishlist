import type { DetailedWishlist } from './wishlist.types';

import { useNavigate, useSearch } from '@tanstack/react-router';
import { CalendarDays, EyeOff, Globe, Link2, Pencil, TreePine, UserRound } from 'lucide-react';

import { WishlistMode } from '../../gql';
import { getAvatarUrl } from '../../utils/wishlist.utils';
import { Description } from '../common/Description';
import { PageBreadcrumbs } from '../common/PageBreadcrumbs';
import {
  MetaChip,
  MetaChipButton,
  PageHero,
  PageHeroAbout,
  PageHeroActions,
  PageHeroMedia,
  PageHeroMeta,
  PageHeroTitle,
} from '../common/PageHero';
import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Tooltip } from '../ui/tooltip';
import { ImportItemsButton } from './ImportItemsButton';
import { findListSecretSanta } from './secret-santa-list';
import { WishlistAvatar } from './WishlistAvatar';
import { wishlistBreadcrumbs } from './wishlist-breadcrumbs';
import { WISHLIST_MODE_LABELS } from './wishlist-mode';

/** Icon only on phones, where the text stays for screen readers. */
const COMPACT_ACTION = 'max-sm:size-11 max-sm:px-0';

export type WishlistHeaderProps = {
  wishlist: DetailedWishlist;
  currentUserCanEdit: boolean;
  isShared: boolean;
  hasImportableItems: boolean;
  onOpenEventDialog: () => void;
  onOpenImportDialog: () => void;
};

export const WishlistHeader = ({
  wishlist,
  currentUserCanEdit,
  isShared,
  hasImportableItems,
  onOpenEventDialog,
  onOpenImportDialog,
}: WishlistHeaderProps) => {
  const navigate = useNavigate();
  const { fromEvent } = useSearch({ from: '/_authenticated/_with-layout/wishlists/$wishlistId/' });
  const eventsCount = wishlist.events.length;
  const secretSanta = findListSecretSanta(wishlist.events);
  const owners = [wishlist.owner, wishlist.coOwner]
    .filter(owner => !!owner)
    .map(owner => `${owner.firstName} ${owner.lastName}`)
    .join(' & ');

  const handleNavigateToEdit = () => {
    void navigate({
      to: '/wishlists/$wishlistId/edit',
      params: { wishlistId: wishlist.id },
      search: fromEvent ? { fromEvent } : {},
    });
  };

  return (
    <>
      <PageBreadcrumbs items={wishlistBreadcrumbs(wishlist, fromEvent, 'wishlist')} />

      <PageHero>
        <PageHeroMedia round>
          <WishlistAvatar
            src={getAvatarUrl({ wishlist, ownerPictureUrl: wishlist.owner.pictureUrl })}
            className="size-14 md:size-19"
          />
        </PageHeroMedia>

        <PageHeroTitle>{wishlist.title}</PageHeroTitle>

        <PageHeroMeta>
          <MetaChip>
            <UserRound />
            {owners}
          </MetaChip>
          {secretSanta ? (
            <MetaChipButton
              className="min-w-0 max-w-full"
              onClick={() => navigate({ to: '/secret-santas/$eventId', params: { eventId: secretSanta.id } })}
            >
              <TreePine />
              <span className="truncate">{secretSanta.title}</span>
            </MetaChipButton>
          ) : null}
          {secretSanta && currentUserCanEdit ? (
            <Popover>
              <PopoverTrigger asChild>
                <MetaChipButton>
                  <EyeOff />
                  {WISHLIST_MODE_LABELS[WishlistMode.Surprise]}
                </MetaChipButton>
              </PopoverTrigger>
              <PopoverContent className="max-w-72 text-sm leading-relaxed">
                Les autres participants voient vos souhaits et les réservent. Vous ne verrez pas ce qui est réservé,
                pour garder la surprise.
              </PopoverContent>
            </Popover>
          ) : null}
          {eventsCount > 0 && !secretSanta && (
            <MetaChipButton type="button" onClick={onOpenEventDialog}>
              <CalendarDays />
              {eventsCount} {eventsCount > 1 ? 'évènements' : 'évènement'}
            </MetaChipButton>
          )}
          {wishlist.isPublic && (
            <MetaChip>
              <Link2 />
              Lien public
            </MetaChip>
          )}
          {isShared && (
            <Popover>
              <PopoverTrigger asChild>
                <MetaChipButton type="button" tone="success">
                  <Globe />
                  {WISHLIST_MODE_LABELS[WishlistMode.Shared]}
                </MetaChipButton>
              </PopoverTrigger>
              <PopoverContent className="max-w-72 text-sm leading-relaxed">
                Tout le monde peut ajouter, cocher ou voir les souhaits cochés, même les gestionnaires de la liste
              </PopoverContent>
            </Popover>
          )}
        </PageHeroMeta>

        {currentUserCanEdit && (
          <PageHeroActions>
            {hasImportableItems && (
              <Tooltip title="Importer des souhaits d'anciennes listes">
                <ImportItemsButton onClick={onOpenImportDialog} className={COMPACT_ACTION}>
                  <span className="max-sm:sr-only">Importer</span>
                </ImportItemsButton>
              </Tooltip>
            )}
            <Button variant="outline" onClick={handleNavigateToEdit} className={COMPACT_ACTION}>
              <Pencil />
              <span className="max-sm:sr-only">Modifier</span>
            </Button>
          </PageHeroActions>
        )}

        {wishlist.description && (
          <PageHeroAbout>
            <Description text={wishlist.description} variant="plain" />
          </PageHeroAbout>
        )}
      </PageHero>
    </>
  );
};
