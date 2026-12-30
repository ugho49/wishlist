import { useGoogleLogin } from '@react-oauth/google';
import { useState } from 'react';

import { useToast } from '../../hooks/useToast';

/** Opens Google to choose an account, and gives the code of that login: what the API needs to know whose it is. */
export function useGoogleCode(onChosen: (googleCode: string) => Promise<void>) {
  const { addToast } = useToast();
  // From the Google window to the end of what needed the code
  const [askingGoogle, setAskingGoogle] = useState(false);

  const openGoogle = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: async ({ code }) => {
      await onChosen(code);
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
