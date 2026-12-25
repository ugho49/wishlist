import type { UserProfileCurrentUserQuery } from '../gql';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { OPTIONAL_QUERY } from '../core/query-client';
import { useUserProfileCurrentUserQuery } from '../gql';
import { useIsSignedIn } from './useIsSignedIn';

export type CurrentUser = Extract<UserProfileCurrentUserQuery['currentUser'], { __typename: 'CurrentUser' }>;

/**
 * The profile of the person signed in, undefined while it loads. Many components read it: only the first one loads
 * it, `AuthenticatedContainerOutlet` keeps it fresh.
 *
 * A page that shows nothing without it asks for it with `required`: it then fails with the failure screen.
 */
export function useCurrentUser({ required = false }: { required?: boolean } = {}): CurrentUser | undefined {
  const isSignedIn = useIsSignedIn();
  const { data } = useUserProfileCurrentUserQuery(undefined, {
    ...(required ? {} : OPTIONAL_QUERY),
    select: d => d.currentUser,
    enabled: isSignedIn,
    refetchOnMount: false,
  });

  // Signed out, the cache still holds the last profile until the pages are left
  return isSignedIn && data?.__typename === 'CurrentUser' ? data : undefined;
}

/** Shows a change of the profile everywhere right away, then checks it with the API. */
export function usePatchCurrentUser() {
  const queryClient = useQueryClient();

  return useCallback(
    (patch: Partial<Omit<CurrentUser, '__typename' | 'id'>>) => {
      const queryKey = useUserProfileCurrentUserQuery.getKey();
      queryClient.setQueryData<UserProfileCurrentUserQuery>(queryKey, current =>
        current?.currentUser.__typename === 'CurrentUser'
          ? { ...current, currentUser: { ...current.currentUser, ...patch } }
          : current,
      );
      void queryClient.invalidateQueries({ queryKey });
    },
    [queryClient],
  );
}
