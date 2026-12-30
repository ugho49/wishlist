import type { AttendeeId, SecretSantaUserId, UserId } from '@wishlist/common';
import type { ReactNode } from 'react';
import type { SecretSantaUserItem } from '../secret-santa.types';
import type { SecretSantaActions } from '../useSecretSantaActions';

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AttendeeRole, EventAttendeeStatus } from '../../../gql';
import { DrawCard } from './DrawCard';

let currentUser: { isEmailVerified: boolean } | undefined;

vi.mock('../../../hooks/useCurrentUser', () => ({ useCurrentUser: () => currentUser }));
vi.mock('../../../hooks/useFeatureFlag', () => ({ useFeatureFlag: () => false }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, search, children }: { to: string; search: { redirectUrl: string }; children: ReactNode }) => (
    <a href={`${to}?redirectUrl=${search.redirectUrl}`}>{children}</a>
  ),
  useLocation: () => '/secret-santas/noel',
}));

const start = vi.fn(async () => true);
const actions = { isPending: false, start } as unknown as SecretSantaActions;

const participant = (id: string): SecretSantaUserItem => ({
  id: id as SecretSantaUserId,
  attendeeId: id as AttendeeId,
  exclusions: [],
  attendee: {
    id: id as AttendeeId,
    status: EventAttendeeStatus.Joined,
    role: AttendeeRole.Participant,
    pendingEmail: null,
    pendingName: null,
    user: { id: id as UserId, firstName: id, lastName: 'Test', email: null, pictureUrl: null },
  },
});

const renderCard = (props: { users?: SecretSantaUserItem[]; started?: boolean } = {}) =>
  render(
    <DrawCard
      users={[participant('lea'), participant('tom')]}
      started={false}
      isPast={false}
      actions={actions}
      {...props}
    />,
  );

const confirmLink = () => screen.queryByRole('link', { name: 'Confirmer mon adresse' });

describe('DrawCard', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('launches the draw once the organizer agrees', () => {
    currentUser = { isEmailVerified: true };
    renderCard();

    expect(confirmLink()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lancer le tirage' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Lancer le tirage' }));

    expect(start).toHaveBeenCalledOnce();
  });

  describe('while the address of the organizer is not confirmed', () => {
    beforeEach(() => {
      currentUser = { isEmailVerified: false };
    });

    it('leads to the code, then back here', () => {
      renderCard();

      expect(screen.queryByRole('button', { name: 'Lancer le tirage' })).toBeNull();
      expect(confirmLink()?.getAttribute('href')).toBe('/verify-email?redirectUrl=/secret-santas/noel');
    });

    it('first says what else the draw is missing', () => {
      renderCard({ users: [participant('lea')] });

      expect(screen.getByText('Ajoutez au moins 2 participants pour pouvoir lancer le tirage.')).toBeDefined();
      expect(confirmLink()).toBeNull();
    });

    it('still lets them cancel a draw', () => {
      renderCard({ started: true });

      expect(screen.getByRole('button', { name: 'Annuler le tirage' })).toBeDefined();
      expect(confirmLink()).toBeNull();
    });
  });
});
