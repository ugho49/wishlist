import type { ItemTakerDetails } from './ItemTakersDialog';

import { describe, expect, it } from 'vitest';

import { reservedIndicatorContent } from './reserved-indicator';

const visible = (id: string): ItemTakerDetails => ({
  id,
  firstName: id,
  lastName: 'Doe',
  takenAt: '2026-12-01T10:00:00.000Z',
  isAnonymous: false,
});
const anonymous: ItemTakerDetails = { id: null, takenAt: '2026-12-02T10:00:00.000Z', isAnonymous: true };

describe('reservedIndicatorContent', () => {
  it('should show the avatars of every reserver when none is anonymous', () => {
    const takers = [visible('alice'), visible('bob')];

    expect(reservedIndicatorContent({ takers, hideReservedByEnabled: true })).toEqual({
      label: 'Réservé',
      avatarTakers: takers,
    });
  });

  it('should say "Réservé" for a single anonymous reservation, without avatar', () => {
    expect(reservedIndicatorContent({ takers: [anonymous], hideReservedByEnabled: true })).toEqual({
      label: 'Réservé',
      avatarTakers: [],
    });
  });

  it('should count the reservations and keep the visible avatars when one is anonymous', () => {
    const me = visible('me');

    expect(reservedIndicatorContent({ takers: [anonymous, me, anonymous], hideReservedByEnabled: true })).toEqual({
      label: 'Réservé ×3',
      avatarTakers: [me],
    });
  });

  it('should keep the previous badge when the feature flag is off', () => {
    const takers = [anonymous, visible('me')];

    expect(reservedIndicatorContent({ takers, hideReservedByEnabled: false })).toEqual({
      label: 'Réservé',
      avatarTakers: takers,
    });
  });
});
