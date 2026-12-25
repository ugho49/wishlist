import type { CurrentUser } from '../../hooks/useCurrentUser';

import { BusinessRuleCode, UserAccountProvider } from '../../gql';

/** How users prove that it is really them: by their password, or by Google when they have none. */
export type IdentityProof = 'password' | 'google';

/** The API wants the password of an account that has one, even when Google is linked. */
export function identityProofOf(user: CurrentUser | undefined): IdentityProof | undefined {
  if (user?.hasPassword) return 'password';
  return user?.accounts?.some(({ provider }) => provider === UserAccountProvider.Google) ? 'google' : undefined;
}

/** For `useSettle`: why the proof was refused. */
export const identityRefusedMessage = (proof: IdentityProof) => ({
  [BusinessRuleCode.IdentityNotConfirmed]:
    proof === 'password'
      ? 'Ce mot de passe est incorrect'
      : "Ce compte Google n'est pas celui qui est lié à votre compte Wishlist",
});
