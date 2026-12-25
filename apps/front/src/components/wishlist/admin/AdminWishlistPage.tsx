import type { WishlistId } from '@wishlist/common';

import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { CalendarDays, Eye, Gift, Info, List, Trash2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { match } from 'ts-pattern';

import {
  isRejection,
  rejectionMessage,
  rejectionPattern,
  useAdminDeleteWishlistMutation,
  useAdminWishlistGetWishlistQuery,
} from '../../../gql';
import { useToast } from '../../../hooks';
import { AdminPageHeader } from '../../admin/AdminPageHeader';
import { AdminTabs } from '../../admin/AdminTabs';
import { ConfirmButton } from '../../common/ConfirmButton';
import { Loader } from '../../common/Loader';
import { Alert } from '../../ui/alert';
import { Avatar } from '../../ui/avatar';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { AdminUserTab } from '../../user/admin/AdminUserPage';
import { WISHLIST_MODE_LABELS } from '../wishlist-mode';
import { AdminListEventsForWishlist } from './AdminListEventsForWishlist';
import { AdminListItemsForWishlist } from './AdminListItemsForWishlist';
import { AdminWishlistInformations } from './AdminWishlistInformations';

export enum AdminWishlistTab {
  info = 'info',
  items = 'items',
  events = 'events',
}

type AdminWishlistPageProps = {
  wishlistId: WishlistId;
};

export const AdminWishlistPage = ({ wishlistId }: AdminWishlistPageProps) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const { tab } = useSearch({ from: '/_authenticated/_with-layout/admin/wishlists/$wishlistId' });
  const navigate = useNavigate({ from: '/admin/wishlists/$wishlistId' });

  const { data, isLoading: loadingWishlist } = useAdminWishlistGetWishlistQuery(
    { id: wishlistId },
    { select: d => d.adminWishlist },
  );
  const wishlist = data?.__typename === 'Wishlist' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const invalidateWishlist = () =>
    queryClient.invalidateQueries({ queryKey: ['AdminWishlistGetWishlist', { id: wishlistId }] });

  const { mutateAsync: deleteWishlistMutation, isPending: loadingDelete } = useAdminDeleteWishlistMutation({
    onError: () => addToast({ message: 'Impossible de supprimer la liste', variant: 'error' }),
  });

  const deleteWishlist = async () => {
    const res = await deleteWishlistMutation({ id: wishlistId });
    match(res.adminDeleteWishlist)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Liste supprimée avec succès', variant: 'success' });
        void queryClient.invalidateQueries({ queryKey: ['AdminListWishlistsForUser'] });
        void queryClient.invalidateQueries({ queryKey: ['AdminEventGetEvent'] });
        if (wishlist) {
          void navigate({
            to: '/admin/users/$userId',
            params: { userId: wishlist.owner.id },
            search: { tab: AdminUserTab.wishlists },
            replace: true,
          });
        } else {
          void navigate({ to: '/admin', replace: true });
        }
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const wishlistTitle = wishlist?.title ?? 'Liste';
  const ownerName = wishlist ? `${wishlist.owner.firstName} ${wishlist.owner.lastName}` : '';
  const createdAtLabel = wishlist?.createdAt
    ? DateTime.fromISO(wishlist.createdAt).toLocaleString(DateTime.DATETIME_MED)
    : undefined;

  const wishlistTabs = [
    { value: AdminWishlistTab.info, label: 'Infos', icon: <Info /> },
    { value: AdminWishlistTab.items, label: `Souhaits (${wishlist?.items.length ?? 0})`, icon: <Gift /> },
    {
      value: AdminWishlistTab.events,
      label: `Évènements (${wishlist?.events.length ?? 0})`,
      icon: <CalendarDays />,
    },
  ];

  return (
    <Loader loading={loadingWishlist}>
      <AdminPageHeader
        title={wishlistTitle}
        breadcrumbs={[
          { label: 'Admin', to: '/admin' },
          { label: 'Utilisateurs', to: '/admin/users' },
          ...(wishlist
            ? [
                {
                  label: ownerName,
                  to: '/admin/users/$userId' as const,
                  params: { userId: wishlist.owner.id },
                  search: { tab: AdminUserTab.wishlists },
                },
              ]
            : []),
          { label: wishlistTitle },
        ]}
        avatar={
          <Avatar src={wishlist?.logoUrl} className="size-16 md:size-22">
            <List />
          </Avatar>
        }
        chips={wishlist ? <Badge variant="secondary">{WISHLIST_MODE_LABELS[wishlist.mode]}</Badge> : null}
        meta={[ownerName ? `de ${ownerName}` : null, createdAtLabel ? `créée le ${createdAtLabel}` : null]
          .filter(Boolean)
          .join(' · ')}
        actions={
          wishlist ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link to="/wishlists/$wishlistId" params={{ wishlistId }}>
                  <Eye /> Voir la liste
                </Link>
              </Button>
              <ConfirmButton
                confirmTitle="Supprimer la liste"
                confirmText="Êtes-vous sûr de vouloir supprimer cette liste ? Tous ses souhaits et leurs réservations seront supprimés."
                variant="destructive-outline"
                size="sm"
                destructive
                loading={loadingDelete}
                disabled={loadingDelete}
                onClick={() => void deleteWishlist()}
              >
                <Trash2 /> Supprimer
              </ConfirmButton>
            </>
          ) : undefined
        }
      />

      {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}

      {wishlist && (
        <AdminTabs
          value={tab}
          tabs={wishlistTabs}
          onChange={newTab => void navigate({ search: prev => ({ ...prev, tab: newTab }), replace: true })}
        >
          {tab === AdminWishlistTab.info && (
            <AdminWishlistInformations wishlist={wishlist} onChanged={() => void invalidateWishlist()} />
          )}
          {tab === AdminWishlistTab.items && <AdminListItemsForWishlist items={wishlist.items} />}
          {tab === AdminWishlistTab.events && <AdminListEventsForWishlist events={wishlist.events} />}
        </AdminTabs>
      )}
    </Loader>
  );
};
