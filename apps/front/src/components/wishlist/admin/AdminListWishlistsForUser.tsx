import type { UserId } from '@wishlist/common';
import type { DataTableColumn } from '../../ui/data-table';
import type { AdminUserWishlistRow } from '../wishlist.types';

import { keepPreviousData } from '@tanstack/react-query';
import { List } from 'lucide-react';
import { DateTime } from 'luxon';
import { useEffect, useMemo, useState } from 'react';

import { isRejection, rejectionMessage, useAdminListWishlistsForUserQuery, WishlistMode } from '../../../gql';
import { AdminBoolean } from '../../admin/AdminBoolean';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { RouterLink } from '../../common/RouterLink';
import { Alert } from '../../ui/alert';
import { Avatar } from '../../ui/avatar';
import { DataTable } from '../../ui/data-table';

const eventTitles = (wishlist: AdminUserWishlistRow) => wishlist.events.map(event => event.title).join(', ');

const getRole = (userId: UserId, wishlist: AdminUserWishlistRow) =>
  userId === wishlist.coOwnerId ? 'Co-propriétaire' : 'Propriétaire';

const getColumns = (userId: UserId): DataTableColumn<AdminUserWishlistRow>[] => [
  {
    id: 'logoUrl',
    header: '',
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
      <AdminMainCell details={`${getRole(userId, wishlist)} · ${eventTitles(wishlist)}`}>
        <RouterLink to="/admin/wishlists/$wishlistId" params={{ wishlistId: wishlist.id }}>
          {wishlist.title}
        </RouterLink>
      </AdminMainCell>
    ),
  },
  {
    id: 'events',
    header: 'Évènements',
    className: 'max-md:hidden',
    sortValue: eventTitles,
    cell: wishlist => (
      <span className="flex flex-wrap gap-x-3 gap-y-1 py-1">
        {wishlist.events.map(event => (
          <RouterLink key={event.id} to="/admin/events/$eventId" params={{ eventId: event.id }}>
            {event.title}
          </RouterLink>
        ))}
      </span>
    ),
  },
  {
    id: 'role',
    header: 'Rôle',
    className: 'max-md:hidden',
    sortValue: wishlist => getRole(userId, wishlist),
    cell: wishlist => getRole(userId, wishlist),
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

type AdminListWishlistsForUserProps = {
  userId: UserId;
};

export const AdminListWishlistsForUser = ({ userId }: AdminListWishlistsForUserProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const columns = useMemo(() => getColumns(userId), [userId]);

  const { data, isLoading: loading } = useAdminListWishlistsForUserQuery(
    { filters: { page: currentPage, userId } },
    { select: d => d.adminWishlists, placeholderData: keepPreviousData },
  );
  const wishlists = data?.__typename === 'AdminGetWishlists' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  useEffect(() => {
    if (wishlists) {
      setTotalElements(wishlists.pagination.totalElements);
      setPageSize(wishlists.pagination.pageSize);
    }
  }, [wishlists]);

  return (
    <>
      {queryRejection && (
        <Alert severity="error" className="mb-4">
          {rejectionMessage(queryRejection)}
        </Alert>
      )}
      <DataTable
        columns={columns}
        rows={wishlists?.data ?? []}
        getRowKey={wishlist => wishlist.id}
        loading={loading}
        emptyText="Aucune liste"
        pagination={{ page: currentPage, pageSize, totalElements, onPageChange: setCurrentPage }}
      />
    </>
  );
};
