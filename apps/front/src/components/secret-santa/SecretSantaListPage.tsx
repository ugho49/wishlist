import { useNavigate, useSearch } from '@tanstack/react-router';

import { isRejection, rejectionMessage, useSecretSantaListPageQuery } from '../../gql';
import { AddLink } from '../common/AddLink';
import { Pagination } from '../common/Pagination';
import { Title } from '../common/Title';
import { Alert } from '../ui/alert';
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
      <Title action={<AddLink to="/secret-santas/new" verb="Créer" object="un Secret Santa" />}>Secret Santa</Title>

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
