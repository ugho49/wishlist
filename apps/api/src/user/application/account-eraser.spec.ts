import type { TransactionManager } from '../../core/database/transaction-manager';
import type { EventRepository } from '../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import type { WishlistItemRepository } from '../../item/domain/wishlist-item.repository';
import type { SecretSantaRepository } from '../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../secret-santa/domain/repository/secret-santa-user.repository';
import type { WishlistRepository } from '../../wishlist/domain/wishlist.repository';
import type { UserRepository } from '../domain/repository/user.repository';

import { EventBuilder } from '../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../test-utils/builders/secret-santa-user.builder';
import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../test-utils/mocks';
import { BucketService } from '../../core/bucket/bucket.service';
import { EventDeparture } from '../../event/application/event-departure';
import { AttendeeRole } from '../../event/domain/attendee-role.enum';
import { Event } from '../../event/domain/model/event.model';
import { EventAttendee } from '../../event/domain/model/event-attendee.model';
import { SecretSanta } from '../../secret-santa/domain/model/secret-santa.model';
import { WishlistMode } from '../../wishlist/domain/wishlist-mode.enum';
import { AccountEraser } from './account-eraser';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('AccountEraser', () => {
  const userRepository = createMock<UserRepository>();
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const bucketService = createMock<BucketService>();
  const transactionManager = createMock<TransactionManager>();
  const tx = {} as never;

  const user = new UserBuilder().withEmail('leaver@test.fr').build();
  const other = new UserBuilder().withEmail('other@test.fr').build();
  let eraser: AccountEraser;

  const attending = (event: Event, secretSanta?: SecretSanta) => {
    eventRepository.findIdsByUserId.mockResolvedValue([event.id]);
    eventRepository.lockByIdOrFail.mockResolvedValue(event);
    secretSantaRepository.findByEventIds.mockResolvedValue(secretSanta ? [secretSanta] : []);
    if (secretSanta) secretSantaRepository.lockByIdOrFail.mockResolvedValue(secretSanta);
  };
  const attendeeOf = (event: Event, email: string): EventAttendee =>
    event.attendees.find(attendee => attendee.getEmail() === email)!;
  const secretSantaOf = (event: Event) =>
    new SecretSantaBuilder()
      .withEventId(event.id)
      .withUsers(event.attendees.map(({ id }) => new SecretSantaUserBuilder().withAttendeeId(id).build()));

  beforeEach(() => {
    mock.clearAllMocks();

    eventRepository.findIdsByUserId.mockResolvedValue([]);
    secretSantaRepository.findByEventIds.mockResolvedValue([]);
    wishlistRepository.findByOwner.mockResolvedValue([]);
    wishlistRepository.lockByIds.mockResolvedValue([]);
    bucketService.getLogoDestination.mockImplementation(id => `logo-of-${id}`);
    transactionManager.runInTransaction.mockImplementation(async fn => fn(tx));

    eraser = new AccountEraser(
      userRepository,
      eventRepository,
      attendeeRepository,
      wishlistRepository,
      bucketService,
      new EventDeparture(
        eventRepository,
        attendeeRepository,
        secretSantaRepository,
        secretSantaUserRepository,
        wishlistRepository,
        createMock<WishlistItemRepository>(),
        bucketService,
      ),
      transactionManager,
    );
  });

  it('should delete the user and their pictures', async () => {
    await eraser.erase(user.id);

    expect(userRepository.delete).toHaveBeenCalledWith(user.id, tx);
    expect(bucketService.removeIfExist.mock.calls.map(([{ destination }]) => destination)).toEqual([
      `pictures/${user.id}/`,
      `pictures/users/${user.id}/`,
    ]);
  });

  it('should fail when a file cannot be deleted, so that nothing is', async () => {
    bucketService.removeIfExist.mockRejectedValueOnce(new Error('bucket down'));

    await expect(eraser.erase(user.id)).rejects.toThrow('bucket down');
  });

  describe('lists', () => {
    it('should give a list shared with a co-owner to them, and delete the others with their logo', async () => {
      const shared = new WishlistBuilder().withOwner(user).withCoOwner(other).withMode(WishlistMode.SHARED).build();
      const own = new WishlistBuilder().withOwner(user).build();
      wishlistRepository.findByOwner.mockResolvedValueOnce([shared, own]);
      wishlistRepository.lockByIds.mockResolvedValueOnce([shared, own]);

      await eraser.erase(user.id);

      expect(wishlistRepository.save).toHaveBeenCalledTimes(1);
      expect(wishlistRepository.save.mock.calls[0]?.[0]).toMatchObject({
        id: shared.id,
        ownerId: other.id,
        coOwnerId: undefined,
      });
      expect(wishlistRepository.delete.mock.calls).toEqual([[own.id, tx]]);
      const removedFiles = bucketService.removeIfExist.mock.calls.map(([{ destination }]) => destination);
      expect(removedFiles).toContain(`logo-of-${own.id}`);
      expect(removedFiles).not.toContain(`logo-of-${shared.id}`);
    });
  });

  describe('events', () => {
    it('should leave the events of the others', async () => {
      const event = new EventBuilder().withCreator(other).withAttendee(user).build();
      attending(event);

      await eraser.erase(user.id);

      expect(attendeeRepository.delete.mock.calls).toEqual([[attendeeOf(event, user.email).id, tx]]);
      expect(attendeeRepository.save).not.toHaveBeenCalled();
      expect(eventRepository.delete).not.toHaveBeenCalled();
    });

    it('should hand their event over to an admin of it first', async () => {
      const admin = new UserBuilder().withEmail('admin-of-event@test.fr').build();
      const event = new EventBuilder()
        .withCreator(user)
        .withPendingAttendee('guest@test.fr', AttendeeRole.ADMIN)
        .withAttendee(other)
        .withAttendee(admin, AttendeeRole.ADMIN)
        .build();
      attending(event);

      await eraser.erase(user.id);

      expect(attendeeRepository.save).toHaveBeenCalledTimes(1);
      expect(attendeeRepository.save.mock.calls[0]?.[0]).toMatchObject({
        id: attendeeOf(event, admin.email).id,
        role: AttendeeRole.CREATOR,
      });
    });

    it('should delete an event where nobody else has an account', async () => {
      const event = new EventBuilder().withCreator(user).withPendingAttendee('guest@test.fr').build();
      attending(event);

      await eraser.erase(user.id);

      expect(eventRepository.delete).toHaveBeenCalledWith(event.id, tx);
    });
  });

  describe('secret santas', () => {
    it('should lock them before their event', async () => {
      const event = new EventBuilder().withCreator(other).withAttendee(user).build();
      const secretSanta = secretSantaOf(event).build();
      attending(event, secretSanta);
      const locks: string[] = [];
      secretSantaRepository.lockByIdOrFail.mockImplementationOnce(() => {
        locks.push('secret santa');
        return Promise.resolve(secretSanta);
      });
      eventRepository.lockByIdOrFail.mockImplementationOnce(() => {
        locks.push('event');
        return Promise.resolve(event);
      });

      await eraser.erase(user.id);

      expect(locks).toEqual(['secret santa', 'event']);
    });

    it('should take the user out of one that is not drawn yet', async () => {
      const event = new EventBuilder().withCreator(other).withAttendee(user).build();
      const secretSanta = secretSantaOf(event).build();
      const attendee = attendeeOf(event, user.email);
      attending(event, secretSanta);

      await eraser.erase(user.id);

      expect(secretSantaUserRepository.delete).toHaveBeenCalledWith(
        secretSanta.users.find(({ attendeeId }) => attendeeId === attendee.id)!,
        tx,
      );
      expect(attendeeRepository.delete).toHaveBeenCalledWith(attendee.id, tx);
    });

    it('should keep the place of the user, without their data, in a draw already made', async () => {
      const event = new EventBuilder().withCreator(user).withAttendee(other).build();
      const [first, second] = event.attendees.map(({ id }) => new SecretSantaUserBuilder().withAttendeeId(id).build());
      const attendee = attendeeOf(event, user.email);
      const drawn = [first!.assignDraw(second!.id), second!.assignDraw(first!.id)];
      attending(event, new SecretSantaBuilder().withEventId(event.id).withUsers(drawn).started().build());

      await eraser.erase(user.id);

      expect(secretSantaUserRepository.delete).not.toHaveBeenCalled();
      expect(attendeeRepository.delete).not.toHaveBeenCalled();
      const [place] = secretSantaUserRepository.saveAll.mock.calls[0]![0];
      const drawnBefore = drawn.find(({ attendeeId }) => attendeeId === attendee.id)!;
      expect(place).toMatchObject({ id: drawnBefore.id, drawUserId: drawnBefore.drawUserId, revealToken: undefined });
      const [left, successor] = attendeeRepository.save.mock.calls.map(([saved]) => saved);
      expect(left).toMatchObject({ id: attendee.id, role: AttendeeRole.PARTICIPANT, user: undefined });
      expect(left?.hasLeft()).toBe(true);
      expect(successor).toMatchObject({ user: { id: other.id }, role: AttendeeRole.CREATOR });
    });

    it.each([
      { case: 'the draw is running', isFinished: false, isDeleted: false },
      { case: 'the event is over', isFinished: true, isDeleted: true },
    ])(
      'should delete the event of guests without account: $isDeleted when $case',
      async ({ isFinished, isDeleted }) => {
        const builder = new EventBuilder().withCreator(user).withPendingAttendee('guest@test.fr');
        const event = isFinished ? builder.finished().build() : builder.build();
        const secretSanta = secretSantaOf(event).started().build();
        attending(event, secretSanta);

        await eraser.erase(user.id);

        expect(eventRepository.delete).toHaveBeenCalledTimes(isDeleted ? 1 : 0);
        expect(secretSantaRepository.delete).toHaveBeenCalledTimes(isDeleted ? 1 : 0);
        expect(attendeeRepository.save).toHaveBeenCalledTimes(isDeleted ? 0 : 1);
      },
    );
  });
});
