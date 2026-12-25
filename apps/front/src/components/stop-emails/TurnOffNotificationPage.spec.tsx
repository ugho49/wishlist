import type { ReactNode } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NotificationType } from '../../gql';
import { TurnOffNotificationPage } from './TurnOffNotificationPage';

const mutateAsync = vi.fn();
const addToast = vi.fn();

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useTurnOffNotificationMutation: () => ({ mutateAsync, isPending: false }),
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('../common/PublicPage', () => ({
  PublicPage: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock('../SEO', () => ({ SEO: () => null }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const open = (slug = 'new_items') => render(<TurnOffNotificationPage slug={slug} token="token" />);
const confirm = () => fireEvent.click(screen.getByRole('button', { name: 'Ne plus la recevoir' }));

describe('TurnOffNotificationPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ['new_items', 'Nouveaux souhaits', NotificationType.NewItems],
    ['birthday_reminder', "Rappel d'anniversaire", NotificationType.BirthdayReminder],
    ['news', 'Nouveautés de Wishlist', NotificationType.News],
  ])('turns %s off once confirmed', async (slug, title, type) => {
    mutateAsync.mockResolvedValueOnce({ turnOffNotification: { __typename: 'VoidOutput' } });
    open(slug);

    expect(screen.getByText(title)).toBeDefined();
    expect(mutateAsync).not.toHaveBeenCalled();
    confirm();

    expect(await screen.findByRole('heading', { name: "C'est noté, vous ne la recevrez plus" })).toBeDefined();
    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({ input: { type, token: 'token' } });
  });

  it('leads to the settings when the link is no longer valid', async () => {
    mutateAsync.mockResolvedValueOnce({ turnOffNotification: { __typename: 'NotFoundRejection' } });
    open();
    confirm();

    await vi.waitFor(() =>
      expect(addToast).toHaveBeenCalledWith({
        message: expect.stringContaining('depuis votre profil'),
        variant: 'error',
      }),
    );
  });

  it('offers nothing for a notification that cannot be turned off', () => {
    open('secret_santa');

    expect(screen.queryByRole('button')).toBeNull();
  });
});
