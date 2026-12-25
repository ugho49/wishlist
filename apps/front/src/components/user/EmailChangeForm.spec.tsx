import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessRuleCode } from '../../gql';
import { EmailChangeForm } from './EmailChangeForm';

const mutateAsync = vi.fn();
const addToast = vi.fn();
const askGoogle = vi.fn();

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useRequestUserEmailChangeMutation: () => ({ mutateAsync }),
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('@react-oauth/google', () => ({
  useGoogleLogin: (options: { onSuccess: (response: { code: string }) => void }) => () =>
    askGoogle(() => options.onSuccess({ code: 'google-code' })),
}));

const type = (label: string, value: string) => fireEvent.input(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Demander le changement' }));

describe('EmailChangeForm', () => {
  const onSettled = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mutateAsync.mockResolvedValue({ requestEmailChange: { __typename: 'VoidOutput', success: true } });
  });

  it('asks for the password', async () => {
    render(<EmailChangeForm proof="password" onSettled={onSettled} />);
    type('Nouvelle adresse email', 'lea@test.fr');
    submit();

    expect(await screen.findByText('Ce champ ne peut pas être vide')).toBeDefined();
    expect(mutateAsync).not.toHaveBeenCalled();

    type('Mot de passe actuel', 'Secret123!');
    submit();

    await waitFor(() => expect(onSettled).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({ input: { newEmail: 'lea@test.fr', password: 'Secret123!' } });
    expect(askGoogle).not.toHaveBeenCalled();
  });

  it('says that the password is wrong', async () => {
    mutateAsync.mockResolvedValueOnce({
      requestEmailChange: { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.IdentityNotConfirmed },
    });
    render(<EmailChangeForm proof="password" onSettled={onSettled} />);
    type('Nouvelle adresse email', 'lea@test.fr');
    type('Mot de passe actuel', 'wrong');
    submit();

    await waitFor(() =>
      expect(addToast).toHaveBeenCalledExactlyOnceWith({ message: 'Ce mot de passe est incorrect', variant: 'error' }),
    );
  });

  it('goes through Google when there is no password', async () => {
    askGoogle.mockImplementationOnce((succeed: () => void) => succeed());
    render(<EmailChangeForm proof="google" onSettled={onSettled} />);
    expect(screen.queryByLabelText('Mot de passe actuel')).toBeNull();
    type('Nouvelle adresse email', 'lea@test.fr');
    submit();

    await waitFor(() => expect(onSettled).toHaveBeenCalledOnce());
    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({
      input: { newEmail: 'lea@test.fr', googleCode: 'google-code' },
    });
  });
});
