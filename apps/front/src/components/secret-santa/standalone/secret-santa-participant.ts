type Participant = {
  pendingEmail?: string | null;
  pendingName?: string | null;
  user?: { firstName: string; lastName: string } | null;
};

/** The account's name, else how the organizer called them, else their email. */
export const participantName = ({ user, pendingName, pendingEmail }: Participant) =>
  user ? `${user.firstName} ${user.lastName}` : (pendingName ?? pendingEmail ?? '');

export const participantInitials = (participant: Participant) =>
  participantName(participant)
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase() ?? '')
    .join('');
