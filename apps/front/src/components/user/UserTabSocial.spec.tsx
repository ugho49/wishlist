import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessRuleCode } from '../../gql';
import { UserTabSocial } from './UserTabSocial';

const linkGoogle = vi.fn();
const unlinkAccount = vi.fn();
const patchCurrentUser = vi.fn();
const addToast = vi.fn();
const openGoogle = vi.fn();

const GOOGLE = { id: 'google-1', provider: 'GOOGLE', email: 'lea@gmail.test' };
let currentUser: { hasPassword: boolean; accounts: (typeof GOOGLE)[] };

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useUnlinkCurrentUserAccountMutation: () => ({ mutateAsync: unlinkAccount, isPending: false }),
  useLinkCurrentUserWithGoogleMutation: () => ({ mutateAsync: linkGoogle }),
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('../../hooks/useCurrentUser', () => ({
  useCurrentUser: () => currentUser,
  usePatchCurrentUser: () => patchCurrentUser,
}));
vi.mock('@react-oauth/google', () => ({
  useGoogleLogin: (options: { onSuccess: (response: { code: string }) => void }) => () => {
    openGoogle();
    options.onSuccess({ code: 'google-code' });
  },
}));

describe('UserTabSocial', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    unlinkAccount.mockResolvedValue({ unlinkCurrentUserAccount: { __typename: 'VoidOutput', success: true } });
    linkGoogle.mockResolvedValue({ linkCurrentUserWithGoogle: { __typename: 'UserAccount', ...GOOGLE } });
  });
  afterEach(cleanup);

  describe('with a password and no Google account', () => {
    const continueWithGoogle = (password: string) => {
      render(<UserTabSocial />);
      fireEvent.click(screen.getByRole('button', { name: 'Lier votre compte Google' }));
      fireEvent.input(screen.getByLabelText('Mot de passe actuel'), { target: { value: password } });
      fireEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));
    };

    beforeEach(() => {
      currentUser = { hasPassword: true, accounts: [] };
    });

    it('opens Google once the password is typed', async () => {
      continueWithGoogle('');

      expect(await screen.findByText('Ce champ ne peut pas être vide')).toBeDefined();
      expect(openGoogle).not.toHaveBeenCalled();
    });

    it('links the chosen Google account, with the password', async () => {
      continueWithGoogle('Secret123!');

      await waitFor(() =>
        expect(patchCurrentUser).toHaveBeenCalledExactlyOnceWith({ accounts: [expect.objectContaining(GOOGLE)] }),
      );
      expect(linkGoogle).toHaveBeenCalledExactlyOnceWith({ input: { code: 'google-code', password: 'Secret123!' } });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('stays open when the password is wrong', async () => {
      linkGoogle.mockResolvedValueOnce({
        linkCurrentUserWithGoogle: { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.IdentityNotConfirmed },
      });
      continueWithGoogle('wrong');

      await waitFor(() =>
        expect(addToast).toHaveBeenCalledExactlyOnceWith({
          message: 'Ce mot de passe est incorrect',
          variant: 'error',
        }),
      );
      expect(screen.getByRole('dialog')).toBeDefined();
      expect(patchCurrentUser).not.toHaveBeenCalled();
    });
  });

  it('unlinks Google from an account that has a password', async () => {
    currentUser = { hasPassword: true, accounts: [GOOGLE] };
    render(<UserTabSocial />);

    fireEvent.click(screen.getByRole('button', { name: 'Dissocier' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }));

    await waitFor(() => expect(patchCurrentUser).toHaveBeenCalledExactlyOnceWith({ accounts: [] }));
    expect(unlinkAccount).toHaveBeenCalledExactlyOnceWith({ accountId: 'google-1' });
  });

  it('says what to do first when Google is the only way to sign in', () => {
    currentUser = { hasPassword: false, accounts: [GOOGLE] };
    render(<UserTabSocial />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/Google est votre seul moyen de connexion/)).toBeDefined();
  });
});
