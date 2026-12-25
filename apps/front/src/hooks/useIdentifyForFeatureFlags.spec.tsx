import type { CurrentUser } from './useCurrentUser';

import { renderHook } from '@testing-library/react';

import { useIdentifyForFeatureFlags } from './useIdentifyForFeatureFlags';

const LEA = { id: 'lea', email: 'lea@test.fr', firstName: 'Léa', lastName: 'Bernard' } as CurrentUser;

const identify = vi.fn();
let currentUser: CurrentUser | undefined;

vi.mock('launchdarkly-react-client-sdk', () => ({ useLDClient: () => client }));
vi.mock('./useCurrentUser', () => ({ useCurrentUser: () => currentUser }));

const client = { identify };

describe('useIdentifyForFeatureFlags', () => {
  beforeEach(() => {
    identify.mockReset().mockResolvedValue({});
    currentUser = undefined;
  });

  it('should not ask again for the flags of an anonymous visitor', () => {
    renderHook(() => useIdentifyForFeatureFlags());

    expect(identify).not.toHaveBeenCalled();
  });

  it('should ask for the flags of the user once their profile is known, then for the anonymous ones after a logout', () => {
    const { rerender } = renderHook(() => useIdentifyForFeatureFlags());

    currentUser = LEA;
    rerender();
    expect(identify).toHaveBeenCalledTimes(1);
    expect(identify).toHaveBeenLastCalledWith({
      kind: 'user',
      key: 'lea',
      email: 'lea@test.fr',
      firstName: 'Léa',
      lastName: 'Bernard',
    });

    currentUser = undefined;
    rerender();
    expect(identify).toHaveBeenCalledTimes(2);
    expect(identify).toHaveBeenLastCalledWith({ anonymous: true });
  });
});
