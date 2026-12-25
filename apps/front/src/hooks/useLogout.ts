import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';
import { useDispatch } from 'react-redux';

import { AuthService } from '../core/services/auth.service';
import { revokeSession } from '../core/services/session-refresh';
import { resetAuthState } from '../core/store/features/authSlice';
import { forgetPushSubscription } from './usePushNotifications';

const authService = new AuthService();

type LogoutOptions = {
  /** Where to go then, a page open to all. */
  to?: '/login' | '/';
};

export function useLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useCallback(
    async ({ to = '/login' }: LogoutOptions = {}) => {
      const refreshToken = authService.refreshTokenService.getTokenFromLocalStorage();

      // While the token is still valid: the next account on this browser must not get this one's notifications
      await forgetPushSubscription();

      // Drop the tokens first: no request can use them anymore, and the authenticated layout
      // sees a logout instead of an expired session.
      dispatch(resetAuthState());
      const revocation = refreshToken ? revokeSession(refreshToken) : Promise.resolve();

      // Keep the cache while the authenticated pages are mounted: clearing it under them makes
      // their queries refetch right away without a token and cache the UnauthorizedRejection.
      await queryClient.cancelQueries();
      try {
        await navigate({ to });
      } finally {
        queryClient.clear();
      }

      await revocation;
    },
    [dispatch, navigate, queryClient],
  );
}
