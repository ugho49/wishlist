import type { ReactNode } from 'react';

import { GoogleOAuthProvider } from '@react-oauth/google';

import { environment } from '../../environment';

/**
 * Loads the login script of Google, which tells Google about the visit: only around the pages with a button that needs
 * it (login, sign-up, profile), never at the root.
 */
export const GoogleProvider = ({ children }: { children: ReactNode }) => (
  <GoogleOAuthProvider clientId={environment.googleClientId}>{children}</GoogleOAuthProvider>
);
