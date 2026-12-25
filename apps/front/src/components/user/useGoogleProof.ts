import { useGoogleLogin } from '@react-oauth/google';
import { useState } from 'react';

import { useToast } from '../../hooks/useToast';

/** Opens Google to choose the linked account again, for users without a password who have to prove who they are. */
export function useGoogleProof(onProved: (googleCode: string) => Promise<void>) {
  const { addToast } = useToast();
  // From the Google window to the end of what needed the proof
  const [askingGoogle, setAskingGoogle] = useState(false);

  const openGoogle = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: async ({ code }) => {
      await onProved(code);
      setAskingGoogle(false);
    },
    onError: () => {
      setAskingGoogle(false);
      addToast({ message: "Une erreur s'est produite", variant: 'error' });
    },
    // The window was closed, or the browser blocked it
    onNonOAuthError: () => setAskingGoogle(false),
  });

  const askGoogle = () => {
    setAskingGoogle(true);
    openGoogle();
  };

  return { askGoogle, askingGoogle };
}
