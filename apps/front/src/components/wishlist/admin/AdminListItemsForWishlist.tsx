import type { DataTableColumn } from '../../ui/data-table';
import type { AdminWishlistItem } from '../wishlist.types';

import { ExternalLink, Gift } from 'lucide-react';
import { DateTime } from 'luxon';

import { AdminBoolean } from '../../admin/AdminBoolean';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { Rating } from '../../common/Rating';
import { RouterLink } from '../../common/RouterLink';
import { Avatar } from '../../ui/avatar';
import { DataTable } from '../../ui/data-table';

// The admin screens get every reserver from the API: the fallback only satisfies the nullable type
const takerName = (taker: AdminWishlistItem['takers'][number]) =>
  taker.user ? `${taker.user.firstName} ${taker.user.lastName}` : 'Anonyme';

const takerNames = (item: AdminWishlistItem) => item.takers.map(takerName).join(', ');

const columns: DataTableColumn<AdminWishlistItem>[] = [
  {
    id: 'pictureUrl',
    header: <span className="sr-only">Photo</span>,
    className: 'w-12 pr-0',
    cell: item => (
      <Avatar square src={item.pictureUrl} className="size-9 align-middle">
        <Gift />
      </Avatar>
    ),
  },
  {
    id: 'name',
    header: 'Nom',
    className: ADMIN_MAIN_COLUMN,
    sortValue: item => item.name,
    cell: item => (
      <AdminMainCell details={item.takers.length > 0 ? `Réservé par ${takerNames(item)}` : undefined}>
        {item.url ? (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1.5 align-bottom text-primary underline-offset-4 hover:underline"
          >
            <span className="truncate">{item.name}</span>
            <ExternalLink aria-hidden className="size-3.5 shrink-0" />
          </a>
        ) : (
          item.name
        )}
      </AdminMainCell>
    ),
  },
  {
    id: 'score',
    header: 'Envie',
    align: 'center',
    sortValue: item => item.score ?? 0,
    cell: item => (item.score ? <Rating value={item.score} size="small" readOnly /> : '—'),
  },
  {
    id: 'isSuggested',
    header: 'Suggéré',
    align: 'center',
    className: 'max-md:hidden',
    sortValue: item => Number(Boolean(item.isSuggested)),
    cell: item => <AdminBoolean value={Boolean(item.isSuggested)} />,
  },
  {
    id: 'takers',
    header: 'Réservé par',
    className: 'max-md:hidden',
    sortValue: takerNames,
    cell: item => {
      if (item.takers.length === 0) return '—';
      return (
        <span className="flex flex-wrap gap-x-3 gap-y-1 py-1">
          {item.takers.map((taker, index) =>
            taker.userId ? (
              <RouterLink key={taker.userId} to="/admin/users/$userId" params={{ userId: taker.userId }}>
                {takerName(taker)}
              </RouterLink>
            ) : (
              <span key={`anonymous-${index}`}>{takerName(taker)}</span>
            ),
          )}
        </span>
      );
    },
  },
  {
    id: 'createdAt',
    header: 'Ajouté le',
    className: 'whitespace-nowrap max-md:hidden',
    sortValue: item => new Date(item.createdAt),
    cell: item => DateTime.fromISO(item.createdAt).toLocaleString(DateTime.DATETIME_MED),
  },
];

type AdminListItemsForWishlistProps = {
  items: AdminWishlistItem[];
};

export const AdminListItemsForWishlist = ({ items }: AdminListItemsForWishlistProps) => (
  <DataTable columns={columns} rows={items} getRowKey={item => item.id} emptyText="Aucun souhait" />
);
