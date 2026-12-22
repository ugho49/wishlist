import { useNavigate, useSearch } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { isRejection, rejectionMessage, useEventListPageGetEventsQuery } from '../../gql';
import { FabAutoGrow } from '../common/FabAutoGrow';
import { Pagination } from '../common/Pagination';
import { Title } from '../common/Title';
import { Alert } from '../ui/alert';
import { EmptyEventsState } from './EmptyEventsState';
import { EventCard } from './EventCard';
import { EventCardSkeleton } from './EventCardSkeleton';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'] as const;

const GRID_CLASSES = 'grid grid-cols-1 gap-3 md:gap-5 lg:grid-cols-2';

export const EventListPage = () => {
  const { page: currentPage } = useSearch({ from: '/_authenticated/_with-layout/events/' });
  const navigate = useNavigate();
  const { data, isLoading: loading } = useEventListPageGetEventsQuery(
    { filters: { page: currentPage } },
    { select: d => d.events },
  );
  const pagedEvents = data?.__typename === 'GetEventsPagedResponse' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const events = pagedEvents?.data ?? [];
  const totalElements = pagedEvents?.pagination.totalElements ?? 0;
  const totalPages = pagedEvents?.pagination.totalPages;

  const handleAddEventClick = () => navigate({ to: '/events/new' });

  return (
    <>
      {(loading || totalElements > 0) && <Title>Évènements</Title>}

      {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}

      {loading && (
        <div className={GRID_CLASSES} aria-busy>
          {SKELETON_KEYS.map(key => (
            <EventCardSkeleton key={key} />
          ))}
        </div>
      )}

      {!loading && events.length > 0 && (
        <div className={GRID_CLASSES}>
          {events.map(event => (
            <EventCard key={event.id} event={event} />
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
              navigate({ from: '/events/', search: prev => ({ ...prev, page: value }), replace: true })
            }
          />

          <FabAutoGrow label="Créer un évènement" icon={<Plus />} onClick={() => handleAddEventClick()} />
        </>
      )}

      {totalElements === 0 && !loading && !queryRejection && (
        <EmptyEventsState className="mt-12 md:mt-24" onAddEventClick={() => handleAddEventClick()} />
      )}
    </>
  );
};
