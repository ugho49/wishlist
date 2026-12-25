type Attendee = {
  pendingEmail?: string | null;
  /** How the organizer called someone without an account. */
  pendingName?: string | null;
  user?: { firstName: string; lastName: string } | null;
};

/** Under the name of someone who deleted their account, or took their address back, after a draw they took part in. */
export const LEFT_ATTENDEE_DETAIL = 'Ne participe plus';

/** To whoever drew them. */
export const DRAWN_LEFT_MESSAGE = "Cette personne s'est retirée. Il faut refaire le tirage.";

/** The name of the account, else how the organizer called them, else their email, which only the organizers see. */
export const attendeeName = ({ user, pendingName, pendingEmail }: Attendee) =>
  user ? `${user.firstName} ${user.lastName}` : (pendingName ?? pendingEmail ?? 'Invité');

export const attendeeInitials = (attendee: Attendee) => {
  const words = attendee.user
    ? [attendee.user.firstName, attendee.user.lastName]
    : attendeeName(attendee).split(/\s+/).slice(0, 2);
  const initials = words.map(word => word[0] ?? '').join('');
  return initials.toUpperCase() || '?';
};
