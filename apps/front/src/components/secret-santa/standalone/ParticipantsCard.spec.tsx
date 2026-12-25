import type { AttendeeId, EventId, SecretSantaUserId, UserId } from '@wishlist/common';
import type { SecretSantaUserItem } from '../secret-santa.types';
import type { SecretSantaActions } from '../useSecretSantaActions';

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AttendeeRole, EventAttendeeStatus } from '../../../gql';
import { ParticipantsCard } from './ParticipantsCard';

vi.mock('../../../hooks/useToast', () => ({ useToast: () => ({ addToast: vi.fn() }) }));

const setJoinLink = vi.fn(async () => true);
const actions = { isPending: false, setJoinLink } as unknown as SecretSantaActions;

const participant = (id: string, firstName: string, role: AttendeeRole): SecretSantaUserItem => ({
  id: id as SecretSantaUserId,
  attendeeId: id as AttendeeId,
  exclusions: [],
  attendee: {
    id: id as AttendeeId,
    status: EventAttendeeStatus.Joined,
    role,
    pendingEmail: null,
    pendingName: null,
    user: { id: id as UserId, firstName, lastName: 'Test', email: `${id}@test.fr`, pictureUrl: null },
  },
});

const renderCard = (props: { joinUrl?: string; actions?: SecretSantaActions }) =>
  render(
    <ParticipantsCard
      eventId={'event' as EventId}
      users={[participant('lea', 'Léa', AttendeeRole.Creator), participant('tom', 'Tom', AttendeeRole.Participant)]}
      wishlists={[]}
      title="Noël"
      justCreated={false}
      {...props}
    />,
  );

describe('ParticipantsCard', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('should ask before closing the invitation link', () => {
    renderCard({ actions, joinUrl: 'https://test.fr/join/abc' });

    fireEvent.click(screen.getByRole('button', { name: 'Fermer le lien' }));
    expect(setJoinLink).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Fermer le lien' }));

    expect(setJoinLink).toHaveBeenCalledWith(false);
  });

  it('should still let the organizer manage the participants once the link is closed', () => {
    renderCard({ actions });

    expect(screen.queryByText('Copier')).toBeNull();
    expect(screen.getByRole('button', { name: 'Options pour Tom Test' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir un nouveau lien' }));
    expect(setJoinLink).toHaveBeenCalledWith(true);
  });

  it('should only show who takes part to a participant', () => {
    renderCard({});

    expect(screen.getByText('Tom Test')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
