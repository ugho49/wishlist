import { attendeeInitials, attendeeName } from './attendee-name';

describe('attendeeName', () => {
  it.each([
    [{ user: { firstName: 'Ana', lastName: 'Li' }, pendingName: 'Nana', pendingEmail: 'a@b.fr' }, 'Ana Li', 'AL'],
    [{ pendingName: 'Tata Jo', pendingEmail: 'jo@b.fr' }, 'Tata Jo', 'TJ'],
    [{ pendingEmail: 'jo@b.fr' }, 'jo@b.fr', 'J'],
    [{}, 'Invité', 'I'],
  ])('%o', (attendee, name, initials) => {
    expect(attendeeName(attendee)).toBe(name);
    expect(attendeeInitials(attendee)).toBe(initials);
  });
});
