import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminNewsPage } from './AdminNewsPage';

const setSending = vi.fn();
const sendTest = vi.fn();
let news: Record<string, unknown>;

vi.mock('../../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../../gql')>()),
  useAdminNewsQuery: () => ({ data: news, isLoading: false }),
  useAdminSetNewsSendingMutation: () => ({ mutateAsync: setSending, isPending: false }),
  useAdminSendTestNewsMutation: () => ({ mutateAsync: sendTest, isPending: false }),
}));
vi.mock('../../../hooks/useToast', () => ({ useToast: () => ({ addToast: vi.fn() }) }));
vi.mock('../AdminPageHeader', () => ({ AdminPageHeader: () => null }));

const show = (changes: Record<string, unknown> = {}) => {
  news = {
    __typename: 'AdminNews',
    subject: 'Wishlist fait peau neuve',
    receivedCount: 0,
    remainingCount: 130,
    dailyLimit: 50,
    startedAt: null,
    nextBatchAt: '2027-01-05T10:00:00Z',
    ...changes,
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdminNewsPage />
    </QueryClientProvider>,
  );
};
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('AdminNewsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setSending.mockResolvedValue({ adminSetNewsSending: { __typename: 'AdminNews' } });
    sendTest.mockResolvedValue({ adminSendTestNews: { __typename: 'VoidOutput' } });
  });
  afterEach(cleanup);

  it('says how many accounts get the email, and starts nothing before the answer', async () => {
    show();
    click("Lancer l'envoi");

    expect(await screen.findByRole('alertdialog', { name: 'Envoyer ce mail à 130 comptes ?' })).toBeDefined();
    click('Annuler');
    expect(setSending).not.toHaveBeenCalled();
  });

  it('starts the sending once confirmed', async () => {
    show();
    click("Lancer l'envoi");
    await screen.findByRole('alertdialog');
    click("Lancer l'envoi");

    await waitFor(() => expect(setSending).toHaveBeenCalledExactlyOnceWith({ active: true }));
  });

  it('stops it at once', async () => {
    show({ startedAt: '2027-01-04T10:00:00Z' });
    click("Arrêter l'envoi");

    await waitFor(() => expect(setSending).toHaveBeenCalledExactlyOnceWith({ active: false }));
  });

  it('only offers the test once everybody received the email', () => {
    show({ receivedCount: 130, remainingCount: 0 });

    expect(screen.getAllByRole('button').map(button => button.textContent?.trim())).toEqual(["M'envoyer un test"]);
  });

  it('sends the test without starting anything', async () => {
    show();
    click("M'envoyer un test");

    await waitFor(() => expect(sendTest).toHaveBeenCalledTimes(1));
    expect(setSending).not.toHaveBeenCalled();
  });
});
