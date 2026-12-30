import { useNavigate, useSearch } from '@tanstack/react-router';

import { isRejection, ReservedItemPeriod, rejectionMessage, useReservedItemsListPageQuery } from '../../gql';
import { Card } from '../common/Card';
import { Pagination } from '../common/Pagination';
import { Title } from '../common/Title';
import { PartnerNotice } from '../shop/PartnerNotice';
import { Alert } from '../ui/alert';
import { Checkbox, ChoiceLabel } from '../ui/choice';
import { Progress } from '../ui/feedback';
import { EmptyReservedItemsState } from './EmptyReservedItemsState';
import { ReservedItemRow, ReservedItemRowSkeleton } from './ReservedItemRow';
import { type ReservedItemsPeriod, ReservedItemsPeriodSwitch } from './ReservedItemsPeriodSwitch';
import { bulkPurchaseState, nextBulkPurchase } from './reserved-items-purchase';
import { useSetReservedItemsPurchased } from './useSetReservedItemsPurchased';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6'] as const;

const EMPTY_COPY: Record<ReservedItemsPeriod, { title: string; subtitle: string }> = {
  all: {
    title: 'Aucun cadeau réservé',
    subtitle: 'Les cadeaux que vous réservez sur les listes des autres apparaîtront ici.',
  },
  reserved: {
    title: 'Aucun cadeau réservé',
    subtitle: 'Les cadeaux encore liés à un évènement à venir, ou sans évènement, apparaîtront ici.',
  },
  past: {
    title: 'Aucun cadeau passé',
    subtitle: 'Les cadeaux liés à un évènement déjà terminé apparaîtront ici.',
  },
};

const PERIOD_TO_GQL: Record<ReservedItemsPeriod, ReservedItemPeriod> = {
  all: ReservedItemPeriod.All,
  reserved: ReservedItemPeriod.Reserved,
  past: ReservedItemPeriod.Past,
};

const progressLabel = (purchasedCount: number, totalElements: number) =>
  purchasedCount === totalElements
    ? 'Tout est acheté'
    : `${purchasedCount} / ${totalElements} acheté${purchasedCount > 1 ? 's' : ''}`;

export const ReservedItemsListPage = () => {
  const { page: currentPage, period } = useSearch({ from: '/_authenticated/_with-layout/reserved-items/' });
  const navigate = useNavigate();
  const variables = { filters: { page: currentPage, period: PERIOD_TO_GQL[period] } };
  const { data, isLoading: loading } = useReservedItemsListPageQuery(variables, { select: d => d.myReservedItems });
  const setPurchased = useSetReservedItemsPurchased(variables);
  const pagedItems = data?.__typename === 'GetReservedItemsPagedResponse' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const items = pagedItems?.data ?? [];
  const totalElements = pagedItems?.pagination.totalElements ?? 0;
  const totalPages = pagedItems?.pagination.totalPages;
  const purchasedCount = pagedItems?.purchasedCount ?? 0;
  const pageState = bulkPurchaseState(items);
  const emptyCopy = EMPTY_COPY[period];

  const selectPeriod = (nextPeriod: ReservedItemsPeriod) => {
    void navigate({
      from: '/reserved-items/',
      search: { page: 1, period: nextPeriod },
      replace: true,
    });
  };

  return (
    <>
      <Title>Cadeaux réservés</Title>
      <ReservedItemsPeriodSwitch value={period} onChange={selectPeriod} />

      {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}

      {loading && (
        <Card asChild className="divide-y overflow-hidden p-0 md:p-0">
          <ul aria-busy>
            {SKELETON_KEYS.map(key => (
              <ReservedItemRowSkeleton key={key} />
            ))}
          </ul>
        </Card>
      )}

      {!loading && items.length > 0 && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-1.5 sm:px-3">
            <ChoiceLabel
              className="gap-0 font-medium"
              control={
                <span className="flex size-11 items-center justify-center">
                  <Checkbox
                    checked={pageState === 'some' ? 'indeterminate' : pageState === 'all'}
                    onCheckedChange={() => setPurchased(nextBulkPurchase(items))}
                  />
                </span>
              }
            >
              {`${pageState === 'all' ? 'Tout décocher' : 'Tout cocher'}${(totalPages ?? 1) > 1 ? ' (cette page)' : ''}`}
            </ChoiceLabel>
            <div className="flex items-center gap-3 whitespace-nowrap text-muted-foreground text-sm max-sm:w-full max-sm:px-3">
              <span>{progressLabel(purchasedCount, totalElements)}</span>
              <Progress
                aria-label="Cadeaux achetés"
                value={totalElements > 0 ? (purchasedCount / totalElements) * 100 : 0}
                className="max-sm:flex-1 sm:w-40"
              />
            </div>
          </div>
          <Card asChild className="divide-y overflow-hidden p-0 md:p-0">
            <ul>
              {items.map(item => (
                <ReservedItemRow
                  key={item.id}
                  item={item}
                  onPurchasedChange={purchased => setPurchased({ itemIds: [item.id], purchased })}
                />
              ))}
            </ul>
          </Card>
        </>
      )}

      {totalElements > 0 && (
        <Pagination
          totalPage={totalPages}
          currentPage={currentPage}
          disabled={loading}
          hide={totalPages === 1}
          onChange={value =>
            navigate({ from: '/reserved-items/', search: prev => ({ ...prev, page: value }), replace: true })
          }
        />
      )}

      <PartnerNotice items={items} />

      {totalElements === 0 && !loading && !queryRejection && (
        <EmptyReservedItemsState title={emptyCopy.title} subtitle={emptyCopy.subtitle} className="mt-12" />
      )}
    </>
  );
};
