import type { WelcomeProfileForm } from './welcome-profile';

import { useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { match } from 'ts-pattern';

import { updateUser } from '../../core/store/features/userProfileSlice';
import {
  rejectionMessage,
  rejectionPattern,
  SignupSource,
  useSetSignupSourceMutation,
  useUpdateUserProfileMutation,
  useUserProfileCurrentUserQuery,
} from '../../gql';
import { useToast } from '../../hooks/useToast';

/** Saves what was answered, and says whether it went well. */
export const useSaveWelcomeProfile = () => {
  const { addToast } = useToast();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { data } = useUserProfileCurrentUserQuery(undefined, { select: d => d.currentUser });
  const user = data?.__typename === 'CurrentUser' ? data : undefined;

  const { mutateAsync: updateProfile } = useUpdateUserProfileMutation();
  const { mutateAsync: setSignupSource } = useSetSignupSourceMutation();

  const reject = (rejection: Parameters<typeof rejectionMessage>[0]) => {
    addToast({ message: rejectionMessage(rejection), variant: 'error' });
    return false;
  };

  const saveBirthday = async (birthday: string) => {
    if (!birthday || !user) return !birthday;

    const res = await updateProfile({ input: { firstname: user.firstName, lastname: user.lastName, birthday } });
    return match(res.updateUserProfile)
      .with({ __typename: 'CurrentUser' }, ({ firstName, lastName }) => {
        const { email, pictureUrl } = user;
        dispatch(updateUser({ firstName, lastName, email, pictureUrl: pictureUrl ?? undefined, birthday }));
        return true;
      })
      .with(rejectionPattern, reject)
      .exhaustive();
  };

  const saveSource = async ({ source, detail }: WelcomeProfileForm) => {
    if (!source) return true;

    const res = await setSignupSource({
      input: { source, detail: source === SignupSource.Other ? detail : undefined },
    });
    return match(res.setSignupSource)
      .with({ __typename: 'CurrentUser' }, () => true)
      .with(rejectionPattern, reject)
      .exhaustive();
  };

  return async (form: WelcomeProfileForm): Promise<boolean> => {
    try {
      // One after the other: both write the same user
      const saved = (await saveBirthday(form.birthday)) && (await saveSource(form));
      void queryClient.invalidateQueries({ queryKey: ['UserProfileCurrentUser'] });
      return saved;
    } catch {
      addToast({ message: "Une erreur s'est produite", variant: 'error' });
      return false;
    }
  };
};
