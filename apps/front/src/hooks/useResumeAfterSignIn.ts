import { useEffect, useRef } from 'react';

import { useIsSignedIn } from './useIsSignedIn';

/** Does, once, what a visitor asked for before having an account, as they come back signed in. */
export function useResumeAfterSignIn(requested: boolean, resume: () => void) {
  const isSignedIn = useIsSignedIn();
  const resumedRef = useRef(false);

  useEffect(() => {
    if (!requested || !isSignedIn || resumedRef.current) return;
    resumedRef.current = true;
    resume();
  }, [requested, isSignedIn, resume]);
}
