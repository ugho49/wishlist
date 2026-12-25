import type { EventId, WishlistId } from '@wishlist/common';
import type { PageBreadcrumb } from '../common/PageBreadcrumbs';

import { EventKind } from '../../gql';
import { findListSecretSanta } from './secret-santa-list';

type TrailEvent = { id: EventId; title: string; kind: EventKind };

type WishlistTrailSource = {
  id: WishlistId;
  title: string;
  events: TrailEvent[];
};

const parentBreadcrumbs = (event: TrailEvent | undefined): PageBreadcrumb[] => {
  if (!event) return [{ label: 'Mes listes', to: '/wishlists' }];
  if (event.kind === EventKind.SecretSanta) {
    return [
      { label: 'Secret Santa', to: '/secret-santas' },
      { label: event.title, to: '/secret-santas/$eventId', params: { eventId: event.id } },
    ];
  }
  return [
    { label: 'Évènements', to: '/events' },
    { label: event.title, to: '/events/$eventId', params: { eventId: event.id } },
  ];
};

export const wishlistBreadcrumbs = (
  wishlist: WishlistTrailSource | undefined,
  fromEvent: EventId | undefined,
  current: 'wishlist' | 'edit',
): PageBreadcrumb[] => {
  const crumbs = parentBreadcrumbs(
    wishlist?.events.find(({ id }) => id === fromEvent) ?? findListSecretSanta(wishlist?.events ?? []),
  );

  if (current === 'edit') {
    if (wishlist) {
      crumbs.push({
        label: wishlist.title,
        to: '/wishlists/$wishlistId',
        params: { wishlistId: wishlist.id },
        ...(fromEvent ? { search: { fromEvent } } : {}),
      });
    }
    crumbs.push({ label: 'Modifier' });
    return crumbs;
  }

  crumbs.push({ label: wishlist?.title ?? 'Liste' });
  return crumbs;
};
