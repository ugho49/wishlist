import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { isRejection, rejectionMessage, useSecretSantaListPageQuery } from '../../gql';
import { Pagination } from '../common/Pagination';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/feedback';
import { EmptySecretSantasState } from './EmptySecretSantasState';
import { SecretSantaCard } from './SecretSantaCard';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4'] as const;

const LIST_CLASSES = 'grid gap-3 md:grid-cols-2';

export const SecretSantaListPage = () => {
  const { page: currentPage } = useSearch({
    from: '/_authenticated/_with-layout/secret-santas/',
  });
  const navigate = useNavigate();
  const { data, isLoading: loading } = useSecretSantaListPageQuery(
    { filters: { page: currentPage } },
    { select: d => d.mySecretSantas },
  );
  const pagedSecretSantas = data?.__typename === 'GetSecretSantasPagedResponse' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;

  const secretSantas = pagedSecretSantas?.data ?? [];
  const totalElements = pagedSecretSantas?.pagination.totalElements ?? 0;
  const totalPages = pagedSecretSantas?.pagination.totalPages;

  if (totalElements === 0 && !loading && !queryRejection) {
    return <EmptySecretSantasState />;
  }

  return (
    <>
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-3xl">Secret Santa</h1>
        <Button asChild>
          <Link to="/secret-santas/new">
            <Plus />
            Nouveau
          </Link>
        </Button>
      </header>

      {queryRejection ? <Alert severity="error">{rejectionMessage(queryRejection)}</Alert> : null}

      {loading ? (
        <div aria-busy className={LIST_CLASSES}>
          {SKELETON_KEYS.map(key => (
            <Skeleton key={key} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <ul className={LIST_CLASSES}>
          {secretSantas.map(secretSanta => (
            <li key={secretSanta.id} className="min-w-0">
              <SecretSantaCard secretSanta={secretSanta} />
            </li>
          ))}
        </ul>
      )}

      {totalElements > 0 ? (
        <Pagination
          totalPage={totalPages}
          currentPage={currentPage}
          disabled={loading}
          hide={totalPages === 1}
          onChange={value =>
            navigate({
              from: '/secret-santas/',
              search: prev => ({ ...prev, page: value }),
              replace: true,
            })
          }
        />
      ) : null}
    </>
  );
};
