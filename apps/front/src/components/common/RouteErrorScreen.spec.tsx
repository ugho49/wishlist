import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from '@tanstack/react-router';
import { fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createQueryClient, OPTIONAL_QUERY } from '../../core/query-client';
import { ConnectionError } from '../../gql';
import { RouteErrorScreen } from './RouteErrorScreen';

const load = vi.fn<() => Promise<string>>();

const renderPage = (Page: () => React.ReactNode) => {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });
  const router = createRouter({
    routeTree: createRootRoute({ component: Page }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    defaultErrorComponent: RouteErrorScreen,
  });

  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router as never} />
      </QueryClientProvider>
    </HelmetProvider>,
  );
};

describe('RouteErrorScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    load.mockReset();
  });

  it('replaces a page whose data could not load, then loads it again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    load.mockRejectedValueOnce(new ConnectionError('offline')).mockResolvedValue('Noël');
    renderPage(() => <p>{useQuery({ queryKey: ['page'], queryFn: load }).data ?? 'Aucun évènement'}</p>);

    expect(await screen.findByText('Connexion impossible')).toBeTruthy();
    expect(screen.queryByText('Aucun évènement')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByText('Noël')).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('leaves the page alone when an optional query fails', async () => {
    load.mockRejectedValue(new ConnectionError('offline'));
    renderPage(() => {
      const { isError } = useQuery({ ...OPTIONAL_QUERY, queryKey: ['side'], queryFn: load });
      return <p>{isError ? 'Page sans le détail' : 'Chargement'}</p>;
    });

    expect(await screen.findByText('Page sans le détail')).toBeTruthy();
    expect(screen.queryByText('Connexion impossible')).toBeNull();
  });

  it('asks for a reload when the page itself broke', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderPage(() => {
      throw new Error('chunk not found');
    });

    expect(await screen.findByRole('button', { name: 'Recharger la page' })).toBeTruthy();
  });
});
