import type { WelcomeProfileForm } from './welcome-profile';

import { SignupSource, useSetSignupSourceMutation, useUpdateUserProfileMutation } from '../../gql';
import { useSettle } from '../../hooks';
import { useCurrentUser, usePatchCurrentUser } from '../../hooks/useCurrentUser';

/** Saves what was answered, and says whether it went well. */
export const useSaveWelcomeProfile = () => {
  const settle = useSettle();
  const user = useCurrentUser();
  const patchCurrentUser = usePatchCurrentUser();

  const { mutateAsync: updateProfile } = useUpdateUserProfileMutation();
  const { mutateAsync: setSignupSource } = useSetSignupSourceMutation();

  const saveBirthday = async (birthday: string) => {
    if (!birthday || !user) return !birthday;

    const saved = await settle(
      updateProfile({ input: { firstname: user.firstName, lastname: user.lastName, birthday } }),
    );
    if (saved) patchCurrentUser({ birthday: saved.birthday });
    return Boolean(saved);
  };

  const saveSource = async ({ source, detail }: WelcomeProfileForm) => {
    if (!source) return true;

    const saved = await settle(
      setSignupSource({ input: { source, detail: source === SignupSource.Other ? detail : undefined } }),
    );
    if (saved) patchCurrentUser({ signupSource: source });
    return Boolean(saved);
  };

  // One after the other: both write the same user
  return async (form: WelcomeProfileForm): Promise<boolean> =>
    (await saveBirthday(form.birthday)) && (await saveSource(form));
};
