import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { UserTabSocial } from './UserTabSocial';

const unlinkAccount = vi.fn();
const patchCurrentUser = vi.fn();
const addToast = vi.fn();

const GOOGLE = { id: 'google-1', provider: 'GOOGLE', email: 'lea@gmail.test' };
let currentUser: { hasPassword: boolean; accounts: (typeof GOOGLE)[] };

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useUnlinkCurrentUserAccountMutation: () => ({ mutateAsync: unlinkAccount, isPending: false }),
  useLinkCurrentUserWithGoogleMutation: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('../../hooks/useCurrentUser', () => ({
  useCurrentUser: () => currentUser,
  usePatchCurrentUser: () => patchCurrentUser,
}));
vi.mock('@react-oauth/google', () => ({ useGoogleLogin: () => vi.fn() }));

describe('UserTabSocial', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    unlinkAccount.mockResolvedValue({ unlinkCurrentUserAccount: { __typename: 'VoidOutput', success: true } });
  });
  afterEach(cleanup);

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
