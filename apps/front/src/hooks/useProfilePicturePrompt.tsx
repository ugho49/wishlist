import { useEffect, useState } from 'react';

import { OnboardingService } from '../core/services/onboarding.service';
import { useCurrentUser } from './useCurrentUser';

/** `paused` puts the question off to another page, without counting as shown. */
export const useProfilePicturePrompt = ({ paused = false } = {}) => {
  const { id: userId, pictureUrl } = useCurrentUser() ?? {};
  const [shouldShowPrompt, setShouldShowPrompt] = useState(false);

  useEffect(() => {
    if (!userId || paused) {
      return;
    }

    const onboardingService = new OnboardingService(userId);

    // Don't show prompt if:
    // - User already has a profile picture
    // - We've already shown the prompt
    if (onboardingService.isSetProfilePictureAsBeenShown()) {
      return;
    }

    if (pictureUrl) {
      // We don't want to show the prompt if the user already has a profile picture and decide to remove it afterwards
      onboardingService.markSetProfilePictureAsShown();
      return;
    }

    // Show prompt only for users without profile pictures
    // and after a short delay to avoid interrupting initial loading
    const timer = setTimeout(() => {
      setShouldShowPrompt(true);
      // We mark the prompt as shown to avoid showing it again
      onboardingService.markSetProfilePictureAsShown();
    }, 500); // 500ms delay

    return () => clearTimeout(timer);
  }, [pictureUrl, userId, paused]);

  const handlePromptClosed = () => {
    setShouldShowPrompt(false);
  };

  return {
    shouldShowPrompt,
    handlePromptClosed,
  };
};
