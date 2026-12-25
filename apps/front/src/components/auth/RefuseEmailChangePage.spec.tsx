import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessRuleCode } from '../../gql';
import { RefuseEmailChangePage } from './RefuseEmailChangePage';

const mutateAsync = vi.fn();
const dispatch = vi.fn();
const addToast = vi.fn();

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useAuthRefuseEmailChangeMutation: () => ({ mutateAsync, isPending: false }),
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('react-redux', () => ({ useDispatch: () => dispatch }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const open = (token = 'secret') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RefuseEmailChangePage token={token} />
    </QueryClientProvider>,
  );
const refuse = () => fireEvent.click(screen.getByRole('button', { name: 'Annuler le changement' }));

describe('RefuseEmailChangePage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('does nothing until the button is pressed', () => {
    open();

    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('signs this browser out, then leads to a new password', async () => {
    mutateAsync.mockResolvedValueOnce({ refuseEmailChange: { __typename: 'VoidOutput', success: true } });
    open();
    refuse();

    const link = await screen.findByRole('link', { name: 'Choisir un nouveau mot de passe' });
    expect(link.getAttribute('href')).toBe('/forgot-password');
    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({ input: { token: 'secret' } });
    expect(dispatch).toHaveBeenCalledOnce();
  });

  it('says that it is too late, and who to write to', async () => {
    mutateAsync.mockResolvedValueOnce({
      refuseEmailChange: { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.InvalidVerificationLink },
    });
    open();
    refuse();

    expect(await screen.findByRole('heading', { name: "Ce lien n'est plus valable" })).toBeDefined();
    expect(screen.getByRole('link', { name: 'contact@wishlistapp.fr' })).toBeDefined();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('keeps the button when the API can not answer', async () => {
    mutateAsync.mockRejectedValueOnce(new Error('offline'));
    open();
    refuse();

    await vi.waitFor(() => expect(addToast).toHaveBeenCalledOnce());
    expect(screen.getByRole('button', { name: 'Annuler le changement' })).toBeDefined();
  });
});
