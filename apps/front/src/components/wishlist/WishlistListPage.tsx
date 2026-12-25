import { useNavigate, useSearch } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { isRejection, rejectionMessage, useWishlistListPageQuery } from '../../gql';
import { FabAutoGrow } from '../common/FabAutoGrow';
import { Pagination } from '../common/Pagination';
import { Title } from '../common/Title';
import { Alert } from '../ui/alert';
import { EmptyListsState } from './EmptyListsState';
import { WishlistCardWithEvents } from './WishlistCardWithEvents';
import { WishlistCardWithEventsSkeleton } from './WishlistCardWithEventsSkeleton';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'] as const;

const GRID = 'grid grid-cols-1 gap-3 md:gap-4 lg:grid-cols-2';

export const WishlistListPage = () => {
  const { page: currentPage } = useSearch({ from: '/_authenticated/_with-layout/wishlists/' });
  const { data, isLoading: loading } = useWishlistListPageQuery(
    { filters: { page: currentPage } },
    { select: d => d.wishlists },
  );
  const navigate = useNavigate();
  const wishlists = data?.__typename === 'GetWishlistsPagedResponse' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const totalElements = wishlists?.pagination.totalElements ?? 0;
  const totalPages = wishlists?.pagination.totalPages;

  const handleAddList = () => navigate({ to: '/wishlists/new' });

  return (
    <>
      {(loading || totalElements > 0) && <Title>Mes listes</Title>}

      {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}

      {loading && (
        <div className={GRID} aria-busy>
          {SKELETON_KEYS.map(key => (
            <WishlistCardWithEventsSkeleton key={key} />
          ))}
        </div>
      )}

      {!loading && (
        <div className={GRID}>
          {(wishlists?.data ?? []).map(wishlist => (
            <WishlistCardWithEvents key={wishlist.id} wishlist={wishlist} />
          ))}
        </div>
      )}

      {totalElements > 0 && (
        <>
          <Pagination
            totalPage={totalPages}
            currentPage={currentPage}
            disabled={loading}
            hide={totalPages === 1}
            onChange={value =>
              navigate({ from: '/wishlists/', search: prev => ({ ...prev, page: value }), replace: true })
            }
          />

          <FabAutoGrow label="Créer une liste" icon={<Plus />} onClick={() => handleAddList()} />
        </>
      )}

      {totalElements === 0 && !loading && !queryRejection && (
        <EmptyListsState
          className="mt-12 md:mt-24"
          onAddListClick={() => handleAddList()}
          title="Aucune liste pour le moment"
          subtitle="Créez votre première liste de souhaits et partagez vos envies !"
        />
      )}
    </>
  );
};
