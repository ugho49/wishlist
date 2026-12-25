import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EmailChangeSection } from './EmailChangeSection';

const addToast = vi.fn();
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));

const PENDING = {
  __typename: 'PendingEmailChange',
  newEmail: 'typo@test.fr',
  expiredAt: '2026-12-25T10:20:50.000Z',
};

describe('EmailChangeSection', () => {
  let pending: typeof PENDING | null;
  let queryClient: QueryClient;
  /** What happens on the server when the button is pressed. */
  let cancelEmailChange: () => { __typename: string };

  beforeEach(() => {
    addToast.mockReset();
    pending = PENDING;
    cancelEmailChange = () => {
      pending = null;
      return { __typename: 'VoidOutput' };
    };
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init: RequestInit) => {
        const { query } = JSON.parse(init.body as string) as { query: string };
        const data = query.includes('mutation CancelUserEmailChange')
          ? { cancelEmailChange: cancelEmailChange() }
          : { pendingEmailChange: pending };
        return Promise.resolve(Response.json({ data }));
      }),
    );
    render(
      <QueryClientProvider client={queryClient}>
        <EmailChangeSection />
      </QueryClientProvider>,
    );
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.unstubAllGlobals();
  });

  const pressCancel = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Annuler le changement' }));
  };

  it('should bring the form back once the pending change is cancelled', async () => {
    await pressCancel();

    expect(await screen.findByLabelText('Nouvelle adresse email')).toBeDefined();
    expect(screen.queryByText('typo@test.fr')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: "Changer d'adresse email" }));
    expect(addToast).toHaveBeenCalledExactlyOnceWith({ message: "Changement d'email annulé", variant: 'success' });
  });

  it('should say so when the change was confirmed in the meantime', async () => {
    cancelEmailChange = () => {
      pending = null;
      return { __typename: 'NotFoundRejection' };
    };
    await pressCancel();

    expect(await screen.findByLabelText('Nouvelle adresse email')).toBeDefined();
    expect(addToast).toHaveBeenCalledExactlyOnceWith({
      message: "Ce changement n'est plus en attente : il a déjà été confirmé ou a expiré",
      variant: 'error',
    });
  });

  it('should keep the button when the cancellation failed', async () => {
    cancelEmailChange = () => ({ __typename: 'InternalErrorRejection' });
    await pressCancel();

    await waitFor(() => expect(addToast).toHaveBeenCalledOnce());
    expect(screen.getByRole('button', { name: 'Annuler le changement' })).toBeDefined();
  });
});
