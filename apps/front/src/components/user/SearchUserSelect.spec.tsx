import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SearchUserSelect, toInvitee } from './SearchUserSelect';

const LEA = { id: 'lea', firstName: 'Léa', lastName: 'Bernard', email: null, pictureUrl: null };
const TOM = { id: 'tom', firstName: 'Tom', lastName: 'Martin', email: 'tom@test.fr', pictureUrl: null };

const lookup = vi.fn();
const onChange = vi.fn();

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useUserClosestFriendsQuery: () => ({ data: [LEA, TOM] }),
  useSearchUsersSelectQuery: () => ({ data: [], isFetching: false }),
  useUserByEmailQuery: ({ email }: { email: string }, { enabled }: { enabled: boolean }) => ({
    data: enabled ? lookup(email) : undefined,
    isFetching: false,
  }),
}));

const search = (value: string, excluded: { userIds: string[]; emails: string[] } = { userIds: [], emails: [] }) => {
  render(<SearchUserSelect label="Participant" onChange={onChange} excluded={excluded as never} />);
  const field = screen.getByRole('combobox', { name: 'Participant' });
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value } });
  return screen.findAllByRole('option');
};

describe('SearchUserSelect', () => {
  beforeAll(() => {
    // Not in jsdom, called by cmdk
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('invites someone whose email is hidden by their id', async () => {
    const [option] = await search('léa');
    fireEvent.click(option as HTMLElement);

    expect(toInvitee(onChange.mock.calls[0]?.[0])).toEqual({ userId: 'lea' });
  });

  it('invites the account found by an email with the email that was typed', async () => {
    lookup.mockReturnValue({ __typename: 'UserByEmailOutput', user: { ...LEA, email: undefined } });
    const [option] = await search('Lea@Test.fr');
    fireEvent.click(option as HTMLElement);

    expect(lookup).toHaveBeenLastCalledWith('lea@test.fr');
    expect(toInvitee(onChange.mock.calls[0]?.[0])).toEqual({ email: 'lea@test.fr' });
  });

  it('does not look up the email of someone it already shows', async () => {
    const [option] = await search('tom@test.fr');

    expect(option?.textContent).toContain('Tom Martin');
    expect(lookup).not.toHaveBeenCalled();
  });

  it('cannot pick someone who is already in, whose email is hidden', async () => {
    const [option] = await search('léa', { userIds: ['lea'], emails: [] });

    expect(option?.getAttribute('aria-disabled')).toBe('true');
  });
});
