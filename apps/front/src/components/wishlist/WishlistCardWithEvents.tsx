import type { RootState } from '../../core/store';
import type { WishlistListItem } from './wishlist.types';

import { useNavigate } from '@tanstack/react-router';
import { ChevronRight, Globe, Link2, Lock } from 'lucide-react';
import { DateTime } from 'luxon';
import { useSelector } from 'react-redux';

import { WishlistMode, WishlistOccasion } from '../../gql';
import { cn } from '../../utils/cn';
import { getAvatarUrl } from '../../utils/wishlist.utils';
import { Card } from '../common/Card';
import { EventIcon } from '../event/EventIcon';
import { OCCASIONS } from './public/wishlist-occasion';
import { WishlistAvatar } from './WishlistAvatar';
import { WISHLIST_MODE_LABELS } from './wishlist-mode';

export type WishlistCardWithEventsProps = {
  wishlist: WishlistListItem;
};

const withoutEventLabel = ({ isPublic, occasion }: WishlistListItem) => {
  if (!isPublic) return 'Visible par vous seul';
  return occasion && occasion !== WishlistOccasion.Other
    ? `${OCCASIONS[occasion].label}, partagée par un lien`
    : 'Partagée par un lien';
};

export const WishlistCardWithEvents = ({ wishlist }: WishlistCardWithEventsProps) => {
  const userProfile = useSelector((state: RootState) => state.userProfile);
  const navigate = useNavigate();
  const past =
    wishlist.events.length > 0 &&
    wishlist.events.filter(e => DateTime.fromISO(e.eventDate) < DateTime.now().minus({ days: 1 })).length ===
      wishlist.events.length;

  const isShared = wishlist.mode === WishlistMode.Shared;
  const maxEventsToShow = 1;
  const eventsToShow = wishlist.events
    .toSorted((a, b) => DateTime.fromISO(a.eventDate).toMillis() - DateTime.fromISO(b.eventDate).toMillis())
    .slice(0, maxEventsToShow);
  const remainingEventsCount = wishlist.events.length - maxEventsToShow;

  return (
    <Card
      onClick={() => navigate({ to: '/wishlists/$wishlistId', params: { wishlistId: wishlist.id } })}
      className={cn('flex h-full items-center gap-4 p-4 md:p-4', past && 'bg-muted shadow-none')}
      hoverable
    >
      <WishlistAvatar
        className={cn('size-12', past && 'opacity-60 grayscale')}
        src={getAvatarUrl({ wishlist, ownerPictureUrl: userProfile.pictureUrl })}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'truncate font-heading font-semibold text-lg leading-snug',
              past && 'text-muted-foreground line-through',
            )}
          >
            {wishlist.title}
          </span>
          {isShared && (
            <Globe
              role="img"
              aria-label={WISHLIST_MODE_LABELS[WishlistMode.Shared]}
              className="size-4 shrink-0 text-muted-foreground"
            />
          )}
        </div>

        {eventsToShow.map(event => (
          <div key={event.id} className="mt-1 flex items-center gap-1.5 text-muted-foreground text-sm">
            <EventIcon icon={event.icon ?? undefined} size="small" className={cn(past && 'opacity-60 grayscale')} />
            <span className="truncate">{event.title}</span>
          </div>
        ))}
        {wishlist.events.length === 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-muted-foreground text-sm">
            {wishlist.isPublic ? (
              <Link2 aria-hidden className="size-4 shrink-0" />
            ) : (
              <Lock aria-hidden className="size-4 shrink-0" />
            )}
            <span className="truncate">{withoutEventLabel(wishlist)}</span>
          </p>
        )}
        {remainingEventsCount > 0 && (
          <p className="mt-0.5 text-muted-foreground text-xs">
            et {remainingEventsCount} autre{remainingEventsCount > 1 ? 's' : ''} événement
            {remainingEventsCount > 1 ? 's' : ''}
          </p>
        )}
      </div>

      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </Card>
  );
};
