import type { ReactNode } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessRuleCode } from '../../gql';
import { GuestInvitationsPage } from './GuestInvitationsPage';

const mutateAsync = vi.fn();
const addToast = vi.fn();
let answer: unknown;

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useGuestInvitationsQuery: () => ({ data: answer, isLoading: false }),
  useEraseGuestMutation: () => ({ mutateAsync, isPending: false }),
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('../common/PublicPage', () => ({
  PublicPage: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock('../SEO', () => ({ SEO: () => null }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const invitedTo = (...invitations: { eventTitle: string; hasRunningDraw?: boolean }[]) => ({
  __typename: 'GuestInvitations',
  invitations: invitations.map(invitation => ({ eventDate: '2026-12-24', hasRunningDraw: false, ...invitation })),
});
const open = () => render(<GuestInvitationsPage token="token" />);
const erase = () => fireEvent.click(screen.getByRole('button', { name: 'Effacer mon adresse' }));

describe('GuestInvitationsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows what holds the address, and does nothing until the button is pressed', () => {
    answer = invitedTo({ eventTitle: 'Noël en famille' }, { eventTitle: 'Secret Santa du bureau' });
    open();

    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual([
      expect.stringContaining('Noël en famille'),
      expect.stringContaining('Secret Santa du bureau'),
    ]);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('warns before a draw is lost', () => {
    answer = invitedTo({ eventTitle: 'Secret Santa', hasRunningDraw: true });
    open();

    expect(screen.getByRole('alert').textContent).toContain('vous ne pourrez plus voir à qui vous offrez un cadeau');
  });

  it('erases the address, then says so', async () => {
    answer = invitedTo({ eventTitle: 'Noël' });
    mutateAsync.mockResolvedValueOnce({ eraseGuest: { __typename: 'VoidOutput' } });
    open();
    erase();

    expect(await screen.findByRole('heading', { name: 'Votre adresse est effacée' })).toBeDefined();
    expect(mutateAsync).toHaveBeenCalledExactlyOnceWith({ token: 'token' });
  });

  it('stays there when it did not work', async () => {
    answer = invitedTo({ eventTitle: 'Noël' });
    mutateAsync.mockResolvedValueOnce({
      eraseGuest: { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited },
    });
    open();
    erase();

    await vi.waitFor(() => expect(addToast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' })));
    expect(screen.getByRole('button', { name: 'Effacer mon adresse' })).toBeDefined();
  });

  it.each([
    ['a link that no longer opens', { __typename: 'NotFoundRejection' }, /a déjà été effacée/],
    [
      'too many tries',
      { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited },
      /Trop de tentatives/,
    ],
  ])('explains %s', (_, rejection, message) => {
    answer = rejection;
    open();

    expect(screen.getByText(message)).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Effacer mon adresse' })).toBeNull();
  });
});
