import { useNavigate, useSearch } from '@tanstack/react-router';

import { OPTIONAL_QUERY } from '../../../core/query-client';
import { EventKind, useAdminEventsStatsQuery } from '../../../gql';
import { AdminListPage } from '../../admin/AdminListPage';
import { AdminPageHeader } from '../../admin/AdminPageHeader';
import { AdminListEvents } from './AdminListEvents';

export const AdminListEventsPage = () => {
  const { page: currentPage, search, kind } = useSearch({ from: '/_authenticated/_with-layout/admin/events/' });
  const navigate = useNavigate({ from: '/admin/events/' });
  const { data: statsData } = useAdminEventsStatsQuery({}, { ...OPTIONAL_QUERY, select: d => d.adminEventsStats });
  const stats = statsData?.__typename === 'AdminEventsStats' ? statsData : undefined;

  const changeCurrentPage = (page: number) => {
    void navigate({ search: prev => ({ ...prev, page }), replace: true });
  };

  const changeSearch = (nextSearch: string) => {
    void navigate({ search: prev => ({ ...prev, page: 1, search: nextSearch }), replace: true });
  };

  const changeKind = (nextKind: EventKind) => {
    void navigate({ search: prev => ({ ...prev, page: 1, kind: nextKind }), replace: true });
  };

  return (
    <AdminListPage
      header={
        <AdminPageHeader
          title="Évènements"
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Évènements' }]}
          count={kind === EventKind.Event ? stats?.totalCount : undefined}
        />
      }
    >
      <AdminListEvents
        fill
        currentPage={currentPage}
        search={search}
        kind={kind}
        changeCurrentPage={changeCurrentPage}
        changeSearch={changeSearch}
        changeKind={changeKind}
      />
    </AdminListPage>
  );
};
