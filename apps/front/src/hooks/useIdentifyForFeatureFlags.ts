import { useLDClient } from 'launchdarkly-react-client-sdk';
import { useEffect, useRef } from 'react';

import { useCurrentUser } from './useCurrentUser';

/** Asks for the feature flags of the person signed in. `LDProvider` starts by itself with those of an anonymous visitor. */
export function useIdentifyForFeatureFlags() {
  const ldClient = useLDClient();
  const { id: userId, email, firstName, lastName } = useCurrentUser() ?? {};
  const isIdentifiedRef = useRef(false);

  useEffect(() => {
    if (!ldClient) return;

    if (userId) {
      isIdentifiedRef.current = true;
      void ldClient.identify({ kind: 'user', key: userId, email, firstName, lastName });
    } else if (isIdentifiedRef.current) {
      isIdentifiedRef.current = false;
      void ldClient.identify({ anonymous: true });
    }
  }, [userId, email, firstName, lastName, ldClient]);
}
