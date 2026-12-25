import type { UserId, WishlistId } from '@wishlist/common';
import type { DataTableColumn } from '../../ui/data-table';

import { List } from 'lucide-react';
import { DateTime } from 'luxon';

import { WishlistMode } from '../../../gql';
import { AdminBoolean } from '../../admin/AdminBoolean';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { RouterLink } from '../../common/RouterLink';
import { Avatar } from '../../ui/avatar';
import { DataTable } from '../../ui/data-table';

/**
 * The admin event page supplies these wishlists from its own GraphQL query
 * (the event feature's `Wishlist` type). We describe only the fields the table
 * reads here, in the camelCase GraphQL shape.
 */
export type AdminEventWishlist = {
  id: WishlistId;
  title: string;
  logoUrl?: string | null;
  mode: WishlistMode;
  createdAt: string;
  owner: { id: UserId; firstName: string; lastName: string };
  coOwner?: { id: UserId; firstName: string; lastName: string } | null;
};

const fullName = (user: AdminEventWishlist['owner']) => `${user.firstName} ${user.lastName}`;

const UserLink = ({ user }: { user: AdminEventWishlist['owner'] }) => (
  <RouterLink to="/admin/users/$userId" params={{ userId: user.id }}>
    {fullName(user)}
  </RouterLink>
);

const columns: DataTableColumn<AdminEventWishlist>[] = [
  {
    id: 'logoUrl',
    header: <span className="sr-only">Logo</span>,
    className: 'w-12 pr-0',
    cell: wishlist => (
      <Avatar src={wishlist.logoUrl} className="size-8 align-middle">
        <List />
      </Avatar>
    ),
  },
  {
    id: 'title',
    header: 'Titre',
    className: ADMIN_MAIN_COLUMN,
    sortValue: wishlist => wishlist.title,
    cell: wishlist => (
      <AdminMainCell
        details={[wishlist.owner, wishlist.coOwner].flatMap(user => (user ? fullName(user) : [])).join(', ')}
      >
        <RouterLink to="/admin/wishlists/$wishlistId" params={{ wishlistId: wishlist.id }}>
          {wishlist.title}
        </RouterLink>
      </AdminMainCell>
    ),
  },
  {
    id: 'owner',
    header: 'Propriétaire',
    className: 'max-md:hidden',
    sortValue: wishlist => fullName(wishlist.owner),
    cell: wishlist => <UserLink user={wishlist.owner} />,
  },
  {
    id: 'coOwner',
    header: 'Co-propriétaire',
    className: 'max-md:hidden',
    sortValue: wishlist => (wishlist.coOwner ? fullName(wishlist.coOwner) : undefined),
    cell: wishlist => (wishlist.coOwner ? <UserLink user={wishlist.coOwner} /> : '-'),
  },
  {
    id: 'mode',
    header: 'Partagée',
    align: 'center',
    cell: wishlist => <AdminBoolean value={wishlist.mode === WishlistMode.Shared} />,
  },
  {
    id: 'createdAt',
    header: 'Créé le',
    className: 'whitespace-nowrap max-md:hidden',
    sortValue: wishlist => new Date(wishlist.createdAt),
    cell: wishlist => DateTime.fromISO(wishlist.createdAt).toLocaleString(DateTime.DATETIME_MED),
  },
];

type AdminListWishlistsForEventProps = {
  wishlists: AdminEventWishlist[];
};

export const AdminListWishlistsForEvent = ({ wishlists }: AdminListWishlistsForEventProps) => (
  <DataTable columns={columns} rows={wishlists} getRowKey={wishlist => wishlist.id} emptyText="Aucune liste" />
);
