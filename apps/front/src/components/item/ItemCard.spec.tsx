import type { ICurrentUser, UserId, WishlistId } from '@wishlist/common';

import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';

import { authSlice } from '../../core/store/features/authSlice';
import { useWishlistPageQuery, WishlistMode } from '../../gql';
import { ItemCard } from './ItemCard';

const WISHLIST_ID = 'wishlist-1' as WishlistId;

const taker = (id: string, firstName: string) => ({
  userId: id,
  takenAt: '2026-12-24T10:00:00.000Z',
  isAnonymous: false,
  user: { id, firstName, lastName: 'Doe', pictureUrl: null },
});
type Taker = ReturnType<typeof taker>;

const CURRENT_USER: ICurrentUser = {
  id: 'me' as UserId,
  email: 'alice@test.fr',
  authorities: [],
  isAdmin: false,
  isSuperAdmin: false,
};
const ME = taker('me', 'Alice');
const SOMEONE_ELSE = taker('someone-else', 'Bob');

/** Answers like the API does, from the reservations it holds. `holdNextRead()` keeps the next answer until it is released. */
function fakeApi() {
  let takers: Taker[] = [];
  let hold: Promise<void> | undefined;

  const wishlistAnswer = () => ({
    wishlist: {
      __typename: 'Wishlist',
      id: WISHLIST_ID,
      items: [
        {
          id: 'item-1',
          name: 'Un livre',
          isSuggested: false,
          createdAt: '2026-12-01T10:00:00.000Z',
          takers: [...takers],
        },
      ],
    },
  });

  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const { query, variables } = JSON.parse(init.body as string) as {
      query: string;
      variables: { reserved?: boolean };
    };

    if (query.includes('mutation ToggleItem')) {
      const others = takers.filter(other => other !== ME);
      takers = variables.reserved ? [...others, ME] : others;
      return Response.json({ data: { toggleItem: { __typename: 'ToggleItemOutput', takers } } });
    }

    const data = wishlistAnswer();
    const held = hold;
    hold = undefined;
    await held;
    return Response.json({ data });
  });

  return {
    fetchMock,
    getTakers: () => takers,
    setTakers: (next: Taker[]) => {
      takers = next;
    },
    holdNextRead: () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      hold = promise;
      return resolve;
    },
  };
}

const ListOfARelative = () => {
  const { data } = useWishlistPageQuery({ wishlistId: WISHLIST_ID }, { select: d => d.wishlist });
  if (data?.__typename !== 'Wishlist') return null;

  return data.items.map(item => (
    <ItemCard
      key={item.id}
      item={item}
      wishlist={{ id: WISHLIST_ID, owner: { id: 'relative' }, mode: WishlistMode.Surprise }}
    />
  ));
};

describe('ItemCard', () => {
  let api: ReturnType<typeof fakeApi>;
  let queryClient: QueryClient;

  const openList = () => {
    const store = configureStore({
      reducer: { auth: authSlice.reducer },
      preloadedState: { auth: { accessToken: 'access-token', user: CURRENT_USER } },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <Provider store={store}>
          <ListOfARelative />
        </Provider>
      </QueryClientProvider>,
    );
  };

  beforeEach(() => {
    api = fakeApi();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.stubGlobal('fetch', api.fetchMock);
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.unstubAllGlobals();
  });

  it('should still show my reservation when I leave the list and come back', async () => {
    const list = openList();
    fireEvent.click(await screen.findByRole('button', { name: 'Réserver : Un livre' }));
    await screen.findByRole('button', { name: 'Libérer : Un livre' });

    list.unmount();
    openList();

    // Straight from the cache, before any answer from the API
    expect(screen.getByRole('button', { name: 'Libérer : Un livre' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Réserver : Un livre' })).toBeNull();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(screen.getByRole('button', { name: 'Libérer : Un livre' })).toBeDefined();
    expect(api.getTakers()).toEqual([ME]);
  });

  it('should keep the reservation I already made in another tab', async () => {
    openList();
    const reserve = await screen.findByRole('button', { name: 'Réserver : Un livre' });
    api.setTakers([ME]);

    fireEvent.click(reserve);

    await screen.findByRole('button', { name: 'Libérer : Un livre' });
    expect(api.getTakers()).toEqual([ME]);
  });

  it('should show the reservation someone else made while the list was open', async () => {
    openList();
    await screen.findByRole('button', { name: 'Réserver : Un livre' });

    api.setTakers([SOMEONE_ELSE]);
    await queryClient.refetchQueries({ queryKey: ['WishlistPage'] });

    expect(await screen.findByRole('button', { name: 'Participer : Un livre' })).toBeDefined();
  });

  it('should keep my reservation when an older answer of the API arrives after it', async () => {
    openList();
    const reserve = await screen.findByRole('button', { name: 'Réserver : Un livre' });

    const releaseOldAnswer = api.holdNextRead();
    const oldRead = queryClient.refetchQueries({ queryKey: ['WishlistPage'] });
    fireEvent.click(reserve);
    await screen.findByRole('button', { name: 'Libérer : Un livre' });
    releaseOldAnswer();
    await oldRead;
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(screen.getByRole('button', { name: 'Libérer : Un livre' })).toBeDefined();
  });

  it('should show who reserved in a window, that still opens once closed', async () => {
    api.setTakers([SOMEONE_ELSE]);
    openList();

    for (let opening = 0; opening < 2; opening++) {
      fireEvent.click(await screen.findByRole('button', { name: /voir les réservations de Un livre/ }));
      expect(await screen.findByRole('dialog', { name: 'Réservations' })).toBeDefined();

      fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });
});
