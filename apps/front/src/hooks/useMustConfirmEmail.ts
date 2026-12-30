import { useCurrentUser } from './useCurrentUser';

/** Whether the API would refuse what emails other people. False while the profile loads: the API still checks. */
export function useMustConfirmEmail(): boolean {
  const user = useCurrentUser();
  return user !== undefined && !user.isEmailVerified;
}
