import type { EventId } from '@wishlist/common';
import type { BucketService } from '../../core/bucket/bucket.service';
import type { WishlistItemRepository } from '../../item/domain/wishlist-item.repository';
import type { SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../secret-santa/domain/repository/secret-santa-user.repository';
import type { Wishlist } from '../../wishlist/domain/wishlist.model';
import type { WishlistRepository } from '../../wishlist/domain/wishlist.repository';
import type { EventRepository } from '../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../domain/repository/event-attendee.repository';

import { uuid } from '@wishlist/common';

import { EventBuilder } from '../../../test-utils/builders/event.builder';
import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../test-utils/builders/wishlist.builder';
import { WishlistItemBuilder } from '../../../test-utils/builders/wishlist-item.builder';
import { createMock } from '../../../test-utils/mocks';
import { EventDeparture } from './event-departure';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('EventDeparture', () => {
  const wishlistRepository = createMock<WishlistRepository>();
  const itemRepository = createMock<WishlistItemRepository>();
  const bucketService = createMock<BucketService>();
  const tx = {} as never;

  const departure = new EventDeparture(
    createMock<EventRepository>(),
    createMock<EventAttendeeRepository>(),
    createMock<SecretSantaRepository>(),
    createMock<SecretSantaUserRepository>(),
    wishlistRepository,
    itemRepository,
    bucketService,
  );

  const leaving = new UserBuilder().withEmail('leaving@test.fr').build();
  const other = new UserBuilder().withEmail('other@test.fr').build();
  const event = new EventBuilder().withCreator(other).withAttendee(leaving).build();

  const listOf = (owner = leaving) => new WishlistBuilder().withOwner(owner).withEventIds([event.id]);
  const linked = (lists: Wishlist[], filled: Wishlist[] = []) => {
    wishlistRepository.findByEvent.mockResolvedValue(lists);
    wishlistRepository.lockByIds.mockImplementation(ids => Promise.resolve(lists.filter(({ id }) => ids.includes(id))));
    itemRepository.findByWishlistIds.mockResolvedValue(
      filled.map(({ id }) => new WishlistItemBuilder().withWishlistId(id).build()),
    );
  };
  const saved = () => wishlistRepository.save.mock.calls.map(([{ id, eventIds }]) => ({ id, eventIds }));

  beforeEach(() => mock.clearAllMocks());

  describe('takeListsOut', () => {
    it('should keep a list with wishes, which only its owner sees from then on', async () => {
      const list = listOf().build();
      linked([list], [list]);

      expect(await departure.takeListsOut({ event, ownerId: leaving.id }, tx)).toEqual([]);

      expect(saved()).toEqual([{ id: list.id, eventIds: [] }]);
      expect(wishlistRepository.delete).not.toHaveBeenCalled();
    });

    it('should delete an empty list without any other event', async () => {
      const list = listOf().build();
      linked([list]);

      expect(await departure.takeListsOut({ event, ownerId: leaving.id }, tx)).toEqual([list.id]);

      expect(wishlistRepository.delete).toHaveBeenCalledWith(list.id, tx);
      expect(wishlistRepository.save).not.toHaveBeenCalled();
    });

    it('should keep an empty list which is public, or in another event', async () => {
      const otherEventId = uuid() as EventId;
      const publicList = listOf().asPublic().build();
      const sharedList = listOf().withEventIds([event.id, otherEventId]).build();
      linked([publicList, sharedList]);

      expect(await departure.takeListsOut({ event, ownerId: leaving.id }, tx)).toEqual([]);

      expect(saved()).toEqual([
        { id: publicList.id, eventIds: [] },
        { id: sharedList.id, eventIds: [otherEventId] },
      ]);
    });

    it('should leave the lists of the others alone, unless everybody leaves', async () => {
      const lists = [listOf().build(), listOf(other).build()];
      linked(lists, lists);

      await departure.takeListsOut({ event, ownerId: leaving.id }, tx);
      expect(saved().map(({ id }) => id)).toEqual([lists[0]!.id]);

      wishlistRepository.save.mockClear();
      await departure.takeListsOut({ event }, tx);
      expect(saved().map(({ id }) => id)).toEqual(lists.map(({ id }) => id));
    });
  });

  it('should remove the logos of the deleted lists, whatever happens to one of them', async () => {
    const [first, second] = [listOf().build(), listOf().build()];
    bucketService.getLogoDestination.mockImplementation(id => `logo-of-${id}`);
    bucketService.removeIfExist.mockRejectedValueOnce(new Error('storage down'));

    await departure.removeLogos([first.id, second.id]);

    expect(bucketService.removeIfExist.mock.calls.map(([{ destination }]) => destination)).toEqual([
      `logo-of-${first.id}`,
      `logo-of-${second.id}`,
    ]);
  });
});
