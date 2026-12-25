import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import { RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';

import { ConnectionError } from '../../gql';
import { SEO } from '../SEO';
import { Button } from '../ui/button';
import { EmptyState } from './EmptyState';

/** In place of a page that could not load. The navigation around it still works. */
export const RouteErrorScreen = ({ error }: ErrorComponentProps) => {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();
  const [retrying, setRetrying] = useState(false);
  const isConnectionError = error instanceof ConnectionError;

  // The queries that failed start again as the page comes back
  useEffect(reset, [reset]);

  const retry = async () => {
    // Something else broke, such as a part of the app replaced by a newer version: only a new page repairs it
    if (!isConnectionError) return window.location.reload();
    setRetrying(true);
    await router.invalidate();
    setRetrying(false);
  };

  useEffect(() => {
    if (!isConnectionError) return;
    const onOnline = () => void router.invalidate();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [isConnectionError, router]);

  return (
    <div role="alert" className="flex min-h-[60dvh] items-center justify-center py-10">
      <SEO title="Page indisponible" indexByRobots={false} />
      <EmptyState
        genieVariant="lost"
        title={isConnectionError ? 'Connexion impossible' : "Cette page n'a pas pu s'afficher"}
        subtitle={
          isConnectionError
            ? "Vérifiez votre connexion à internet, puis réessayez. Rien n'est perdu."
            : 'Rechargez-la. Si le problème continue, réessayez dans quelques instants.'
        }
        actions={
          <Button size="lg" loading={retrying} onClick={() => void retry()}>
            <RotateCw />
            {isConnectionError ? 'Réessayer' : 'Recharger la page'}
          </Button>
        }
      />
    </div>
  );
};
