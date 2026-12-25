import type { EventId, WishlistId } from '@wishlist/common';

import { describe, expect, it } from 'vitest';

import { EventKind } from '../../gql';
import { wishlistBreadcrumbs } from './wishlist-breadcrumbs';

const birthday = { id: 'birthday' as EventId, title: 'Anniversaire', kind: EventKind.Event };
const santa = { id: 'santa' as EventId, title: 'Noël au bureau', kind: EventKind.SecretSanta };

const listOf = (...events: (typeof birthday)[]) => ({ id: 'list' as WishlistId, title: 'Liste de Léa', events });
const labels = (...params: Parameters<typeof wishlistBreadcrumbs>) =>
  wishlistBreadcrumbs(...params).map(({ label }) => label);

describe('wishlistBreadcrumbs', () => {
  it('should start from my lists', () => {
    expect(labels(listOf(birthday), undefined, 'wishlist')).toEqual(['Mes listes', 'Liste de Léa']);
    expect(labels(undefined, undefined, 'wishlist')).toEqual(['Mes listes', 'Liste']);
  });

  it('should start from the event the user comes from', () => {
    expect(labels(listOf(birthday, santa), birthday.id, 'wishlist')).toEqual([
      'Évènements',
      'Anniversaire',
      'Liste de Léa',
    ]);
  });

  it('should start from the Secret Santa the list was made for, wherever the user comes from', () => {
    expect(wishlistBreadcrumbs(listOf(santa), undefined, 'edit')).toEqual([
      { label: 'Secret Santa', to: '/secret-santas' },
      { label: 'Noël au bureau', to: '/secret-santas/$eventId', params: { eventId: 'santa' } },
      { label: 'Liste de Léa', to: '/wishlists/$wishlistId', params: { wishlistId: 'list' } },
      { label: 'Modifier' },
    ]);
  });

  it('should not pick a Secret Santa for a list that is also used elsewhere', () => {
    expect(labels(listOf(birthday, santa), undefined, 'wishlist')).toEqual(['Mes listes', 'Liste de Léa']);
    expect(labels(listOf(birthday, santa), santa.id, 'wishlist')).toEqual([
      'Secret Santa',
      'Noël au bureau',
      'Liste de Léa',
    ]);
  });
});
