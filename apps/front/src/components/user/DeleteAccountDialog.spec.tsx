import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessRuleCode } from '../../gql';
import { DeleteAccountDialog } from './DeleteAccountDialog';

const mutateAsync = vi.fn();
const addToast = vi.fn();
const logout = vi.fn();
const askGoogle = vi.fn();

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useDeleteAccountMutation: () => ({ mutateAsync }),
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('../../hooks/useLogout', () => ({ useLogout: () => logout }));
vi.mock('@react-oauth/google', () => ({
  useGoogleLogin: (options: { onSuccess: (response: { code: string }) => void }) => () =>
    askGoogle(() => options.onSuccess({ code: 'google-code' })),
}));

const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement' }));
const typePassword = (value: string) =>
  fireEvent.input(screen.getByLabelText('Mot de passe actuel'), { target: { value } });

describe('DeleteAccountDialog', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mutateAsync.mockResolvedValue({ deleteAccount: { __typename: 'VoidOutput', success: true } });
  });
  afterEach(cleanup);

  it('deletes nothing without the password', async () => {
    render(<DeleteAccountDialog open proof="password" onClose={onClose} />);
    submit();

    expect(await screen.findByText('Ce champ ne peut pas être vide')).toBeDefined();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('signs out, back to the home page, once the account is deleted', async () => {
    render(<DeleteAccountDialog open proof="password" onClose={onClose} />);
    typePassword('Secret123!');
    submit();

    await waitFor(() => expect(logout).toHaveBeenCalledExactlyOnceWith({ to: '/' }));
    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({ input: { password: 'Secret123!' } });
    expect(addToast).toHaveBeenCalledExactlyOnceWith({ message: 'Votre compte est supprimé', variant: 'success' });
  });

  it('stays signed in when the password is wrong', async () => {
    mutateAsync.mockResolvedValueOnce({
      deleteAccount: { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.IdentityNotConfirmed },
    });
    render(<DeleteAccountDialog open proof="password" onClose={onClose} />);
    typePassword('wrong');
    submit();

    await waitFor(() =>
      expect(addToast).toHaveBeenCalledExactlyOnceWith({ message: 'Ce mot de passe est incorrect', variant: 'error' }),
    );
    expect(logout).not.toHaveBeenCalled();
  });

  it('goes through Google when there is no password', async () => {
    askGoogle.mockImplementationOnce((succeed: () => void) => succeed());
    render(<DeleteAccountDialog open proof="google" onClose={onClose} />);
    expect(screen.queryByLabelText('Mot de passe actuel')).toBeNull();
    submit();

    await waitFor(() => expect(logout).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({ input: { googleCode: 'google-code' } });
  });
});
