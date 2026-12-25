import { QueryClient } from '@tanstack/react-query';

/**
 * A query without any data to show throws: the page is replaced by `RouteErrorScreen`, which offers to try again.
 * No page has to handle it, nor may take a failure for an empty list.
 */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        throwOnError: (_error, query) => query.state.data === undefined,
        // Offline, a request fails right away instead of waiting silently for the network
        networkMode: 'always',
        refetchOnReconnect: true,
      },
      mutations: {
        retry: false,
        networkMode: 'always',
      },
    },
  });

/** For what a page can do without: it shows `QueryErrorAlert`, or nothing, instead of failing as a whole. */
export const OPTIONAL_QUERY = { throwOnError: false } as const;
