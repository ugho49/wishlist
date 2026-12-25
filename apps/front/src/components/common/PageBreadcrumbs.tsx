import type { EventId, UserId, WishlistId } from '@wishlist/common';
import type { AdminUserTab } from '../user/admin/admin-user-tab';

import { ChevronRight } from 'lucide-react';

import { RouterLink } from './RouterLink';

type StaticBreadcrumbTo = '/admin' | '/admin/users' | '/admin/events' | '/events' | '/secret-santas' | '/wishlists';

export type PageBreadcrumb =
  | {
      label: string;
      to?: undefined;
    }
  | {
      label: string;
      to: StaticBreadcrumbTo;
    }
  | {
      label: string;
      to: '/events/$eventId' | '/secret-santas/$eventId';
      params: { eventId: EventId };
    }
  | {
      label: string;
      to: '/admin/users/$userId';
      params: { userId: UserId };
      search?: { tab: AdminUserTab };
    }
  | {
      label: string;
      to: '/wishlists/$wishlistId';
      params: { wishlistId: WishlistId };
      search?: { fromEvent: EventId };
    };

type PageBreadcrumbsProps = {
  items: PageBreadcrumb[];
};

const CRUMB_LINK_CLASSES = 'text-muted-foreground no-underline hover:text-foreground hover:underline';

const CrumbLink = ({ crumb }: { crumb: Exclude<PageBreadcrumb, { to?: undefined }> }) => {
  switch (crumb.to) {
    case '/events/$eventId':
    case '/secret-santas/$eventId':
      return (
        <RouterLink to={crumb.to} params={crumb.params} activeOptions={{ exact: true }} className={CRUMB_LINK_CLASSES}>
          {crumb.label}
        </RouterLink>
      );
    case '/admin/users/$userId':
      return (
        <RouterLink
          to="/admin/users/$userId"
          params={crumb.params}
          search={crumb.search}
          activeOptions={{ exact: true }}
          className={CRUMB_LINK_CLASSES}
        >
          {crumb.label}
        </RouterLink>
      );
    case '/wishlists/$wishlistId':
      return (
        <RouterLink
          to="/wishlists/$wishlistId"
          params={crumb.params}
          search={crumb.search}
          activeOptions={{ exact: true }}
          className={CRUMB_LINK_CLASSES}
        >
          {crumb.label}
        </RouterLink>
      );
    default:
      return (
        <RouterLink to={crumb.to} activeOptions={{ exact: true }} className={CRUMB_LINK_CLASSES}>
          {crumb.label}
        </RouterLink>
      );
  }
};

export const PageBreadcrumbs = ({ items }: PageBreadcrumbsProps) => {
  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Fil d'ariane" className="mb-4 text-xs">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((crumb, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${crumb.to ?? 'current'}-${crumb.label}`} className="flex min-w-0 items-center gap-1">
              {isLast || !crumb.to ? <span className="font-medium">{crumb.label}</span> : <CrumbLink crumb={crumb} />}
              {isLast ? null : <ChevronRight aria-hidden className="size-3.5 text-muted-foreground" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
