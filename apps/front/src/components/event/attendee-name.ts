type Attendee = {
  pendingEmail?: string | null;
  /** How the organizer called someone without an account. */
  pendingName?: string | null;
  user?: { firstName: string; lastName: string } | null;
};

/** The name of the account, else how the organizer called them, else their email. */
export const attendeeName = ({ user, pendingName, pendingEmail }: Attendee) =>
  user ? `${user.firstName} ${user.lastName}` : (pendingName ?? pendingEmail ?? '');

export const attendeeInitials = (attendee: Attendee) => {
  const words = attendee.user
    ? [attendee.user.firstName, attendee.user.lastName]
    : attendeeName(attendee).split(/\s+/).slice(0, 2);
  const initials = words.map(word => word[0] ?? '').join('');
  return initials.toUpperCase() || '?';
};
