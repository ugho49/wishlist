import type { EventId } from '@wishlist/common';
import type { SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';

import { uuid } from '@wishlist/common';

import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../test-utils/mocks';
import { WishlistMode } from '../../wishlist/domain/wishlist-mode.enum';
import { RunningDrawParticipants } from './running-draw-participants';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RunningDrawParticipants', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const runningDrawParticipants = new RunningDrawParticipants(secretSantaRepository);

  const owner = new UserBuilder().withEmail('owner@test.fr').build();
  const santa = new UserBuilder().withEmail('santa@test.fr').build();
  const eventId = uuid() as EventId;

  beforeEach(() => mock.clearAllMocks());

  it('should include who shares a running draw with the owner, not the owner', async () => {
    secretSantaRepository.findStartedParticipantsByEventIds.mockResolvedValue(
      new Map([[eventId, [owner.id, santa.id]]]),
    );
    const wishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventId]).build();

    expect(await runningDrawParticipants.includes({ wishlist, userId: santa.id })).toBe(true);
    expect(await runningDrawParticipants.includes({ wishlist, userId: owner.id })).toBe(false);
  });

  it('should include nobody when the owner is not in the draw', async () => {
    secretSantaRepository.findStartedParticipantsByEventIds.mockResolvedValue(new Map([[eventId, [santa.id]]]));
    const wishlist = new WishlistBuilder().withOwner(owner).withEventIds([eventId]).build();

    expect(await runningDrawParticipants.includes({ wishlist, userId: santa.id })).toBe(false);
  });

  it.each([
    ['a shared list', new WishlistBuilder().withOwner(owner).withMode(WishlistMode.SHARED).withEventIds([eventId])],
    ['a list without event', new WishlistBuilder().withOwner(owner)],
  ])('should not look for draws for %s', async (_, builder) => {
    expect(await runningDrawParticipants.includes({ wishlist: builder.build(), userId: santa.id })).toBe(false);
    expect(secretSantaRepository.findStartedParticipantsByEventIds).not.toHaveBeenCalled();
  });
});
