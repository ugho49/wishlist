import { RotateCw } from 'lucide-react';

import { Alert } from '../ui/alert';
import { Button } from '../ui/button';

type QueryErrorAlertProps = {
  /** The query, declared with `OPTIONAL_QUERY`. */
  query: { isError: boolean; isFetching: boolean; refetch: () => unknown };
  className?: string;
};

/** For a part of a page, or a dialog, whose data could not load: the rest stays usable. */
export const QueryErrorAlert = ({ query, className }: QueryErrorAlertProps) =>
  query.isError ? (
    <Alert
      severity="error"
      className={className}
      action={
        <Button variant="outline" size="sm" loading={query.isFetching} onClick={() => void query.refetch()}>
          <RotateCw />
          Réessayer
        </Button>
      }
    >
      Connexion impossible, le chargement a échoué.
    </Alert>
  ) : null;
