import { useCallback } from 'react';

import { useLogout } from './useLogout';
import { useToast } from './useToast';

/** For the logout buttons: says goodbye, then ends the session. */
export function useLogoutWithToast() {
  const { addToast } = useToast();
  const logout = useLogout();

  return useCallback(async () => {
    addToast({ message: 'A bientôt 👋', variant: 'default' });
    await logout();
  }, [addToast, logout]);
}
