import type React from 'react';
import type { RootState } from '../store';

import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useInterval } from 'usehooks-ts';

import { useLogout } from '../../hooks/useLogout';
import { useToast } from '../../hooks/useToast';
import { AuthService } from '../services/auth.service';
import { refreshSessionTokens } from '../services/session-refresh';

const mapAuthState = (state: RootState) => state.auth;
const authService = new AuthService();
const REFRESH_BEFORE_EXPIRY_MS = 60_000;
const CHECK_INTERVAL_MS = 5_000;

export const SessionWatcher: React.FC = () => {
  const { accessToken } = useSelector(mapAuthState);
  const { addToast } = useToast();
  const logout = useLogout();

  const expireSession = useCallback(async () => {
    addToast({ message: 'Votre session a expiré', variant: 'warning' });
    await logout();
  }, [addToast, logout]);

  const endSessionIfExpired = useCallback(async () => {
    const refreshToken = authService.refreshTokenService.getTokenFromLocalStorage();

    if (
      accessToken &&
      authService.accessTokenService.hasSessionId(accessToken) &&
      !authService.accessTokenService.isExpiringWithin(accessToken, REFRESH_BEFORE_EXPIRY_MS)
    ) {
      return;
    }

    if (!refreshToken) {
      if (accessToken) await expireSession();
      return;
    }

    const nextAccessToken = await refreshSessionTokens();
    // A logout or a new login while refreshing: the session we checked is gone, not expired.
    const sameSession = authService.refreshTokenService.getTokenFromLocalStorage() === refreshToken;
    if (!nextAccessToken && sameSession) {
      await expireSession();
    }
  }, [accessToken, expireSession]);

  // The API could not answer: the session may still be good, the next check tries again
  const checkSession = useCallback(() => void endSessionIfExpired().catch(() => undefined), [endSessionIfExpired]);

  useEffect(checkSession, [checkSession]);
  useInterval(checkSession, CHECK_INTERVAL_MS);

  return null;
};
