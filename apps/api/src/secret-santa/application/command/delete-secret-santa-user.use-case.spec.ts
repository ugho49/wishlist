import type { BucketService } from '../../../core/bucket/bucket.service';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import type { WishlistItemRepository } from '../../../item/domain/wishlist-item.repository';
import type { WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { ForbiddenException, NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { WishlistItemBuilder } from '../../../../test-utils/builders/wishlist-item.builder';
import { createMock } from '../../../../test-utils/mocks';
import { EventDeparture } from '../../../event/application/event-departure';
import { Event } from '../../../event/domain/model/event.model';
import { User } from '../../../user/domain/model/user.model';
import { SecretSanta } from '../../domain/model/secret-santa.model';
import { SecretSantaUser } from '../../domain/model/secret-santa-user.model';
import { DeleteSecretSantaUserUseCase } from './delete-secret-santa-user.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('DeleteSecretSantaUserUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const itemRepository = createMock<WishlistItemRepository>();
  const bucketService = createMock<BucketService>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: DeleteSecretSantaUserUseCase;
  let creator: User;
  let participant: User;
  let event: Event;
  let santa: SecretSanta;
  let santaUser: SecretSantaUser;

  beforeEach(() => {
    mock.clearAllMocks();

    creator = new UserBuilder().withEmail('creator@test.fr').build();
    participant = new UserBuilder().withEmail('participant@test.fr').build();
    event = new EventBuilder().withCreator(creator).withAttendee(participant).build();
    const users = event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build());
    santaUser = users[0]!;
    santa = new SecretSantaBuilder().withEventId(event.id).withUsers(users).build();

    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa);
    eventRepository.lockByIdOrFail.mockResolvedValue(event);

    wishlistRepository.findByEvent.mockResolvedValue([]);
    itemRepository.findByWishlistIds.mockResolvedValue([]);

    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new DeleteSecretSantaUserUseCase(
      secretSantaRepository,
      secretSantaUserRepository,
      eventRepository,
      new EventDeparture(
        eventRepository,
        attendeeRepository,
        secretSantaRepository,
        secretSantaUserRepository,
        wishlistRepository,
        itemRepository,
        bucketService,
      ),
      transactionManager,
    );
  });

  it('should reject when the current user cannot edit the event', async () => {
    await expect(
      useCase.execute({
        currentUser: toCurrentUser(participant),
        secretSantaId: santa.id,
        secretSantaUserId: santaUser.id,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(secretSantaUserRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject when the secret santa is already started', async () => {
    secretSantaRepository.lockByIdOrFail.mockResolvedValueOnce(
      new SecretSantaBuilder()
        .withEventId(event.id)
        .withUsers(event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build()))
        .started()
        .build(),
    );

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(creator),
        secretSantaId: santa.id,
        secretSantaUserId: santaUser.id,
      }),
    ).rejects.toMatchObject({ code: 'SECRET_SANTA_ALREADY_STARTED' });
    expect(secretSantaUserRepository.delete).not.toHaveBeenCalled();
  });

  it('should not find a participant of another secret santa', async () => {
    const foreignParticipant = new SecretSantaUserBuilder().build();

    await expect(
      useCase.execute({
        currentUser: toCurrentUser(creator),
        secretSantaId: santa.id,
        secretSantaUserId: foreignParticipant.id,
      }),
    ).rejects.toThrow(NotFoundException);
    expect(secretSantaUserRepository.delete).not.toHaveBeenCalled();
    expect(attendeeRepository.delete).not.toHaveBeenCalled();
  });

  it('should delete the secret santa user', async () => {
    await useCase.execute({
      currentUser: toCurrentUser(creator),
      secretSantaId: santa.id,
      secretSantaUserId: santaUser.id,
    });

    expect(secretSantaUserRepository.delete).toHaveBeenCalledWith(santaUser, expect.anything());
    expect(attendeeRepository.delete).not.toHaveBeenCalled();
  });

  describe('when the secret santa is standalone', () => {
    beforeEach(() => {
      event = new EventBuilder().withCreator(creator).withAttendee(participant).asStandaloneSecretSanta().build();
      santa = new SecretSantaBuilder()
        .withEventId(event.id)
        .withShareToken('sent-link')
        .withUsers(event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build()))
        .build();
      secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa);
      eventRepository.lockByIdOrFail.mockResolvedValue(event);
    });

    it('should also remove the attendee', async () => {
      const removed = santa.users.find(
        user => user.attendeeId === event.attendees.find(a => a.user?.id === participant.id)?.id,
      )!;

      await useCase.execute({
        currentUser: toCurrentUser(creator),
        secretSantaId: santa.id,
        secretSantaUserId: removed.id,
      });

      expect(secretSantaUserRepository.delete).toHaveBeenCalledWith(removed, expect.anything());
      expect(attendeeRepository.delete).toHaveBeenCalledWith(removed.attendeeId, expect.anything());
    });

    it('should replace the invitation link, which would bring them back', async () => {
      const removed = santa.users.find(
        user => user.attendeeId === event.attendees.find(a => a.user?.id === participant.id)?.id,
      )!;
      const remove = () =>
        useCase.execute({
          currentUser: toCurrentUser(creator),
          secretSantaId: santa.id,
          secretSantaUserId: removed.id,
        });

      await remove();

      const saved = secretSantaRepository.save.mock.calls[0]![0];
      expect(saved.shareToken).toMatch(/^[0-9a-z]{20}$/);

      // A closed link stays closed
      secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa.closeJoinLink());
      await remove();

      expect(secretSantaRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should take only the list of the removed participant out of it', async () => {
      const removed = santa.users.find(
        user => user.attendeeId === event.attendees.find(a => a.user?.id === participant.id)?.id,
      )!;
      const removedList = new WishlistBuilder().withOwner(participant).withEventIds([event.id]).build();
      const otherList = new WishlistBuilder().withOwner(creator).withEventIds([event.id]).build();
      wishlistRepository.findByEvent.mockResolvedValueOnce([removedList, otherList]);
      wishlistRepository.lockByIds.mockResolvedValueOnce([removedList]);
      itemRepository.findByWishlistIds.mockResolvedValueOnce([
        new WishlistItemBuilder().withWishlistId(removedList.id).build(),
        new WishlistItemBuilder().withWishlistId(otherList.id).build(),
      ]);

      await useCase.execute({
        currentUser: toCurrentUser(creator),
        secretSantaId: santa.id,
        secretSantaUserId: removed.id,
      });

      expect(wishlistRepository.lockByIds).toHaveBeenCalledWith([removedList.id], expect.anything());
      expect(wishlistRepository.save.mock.calls[0]![0]).toMatchObject({ id: removedList.id, eventIds: [] });
      expect(wishlistRepository.delete).not.toHaveBeenCalled();
    });

    it('should keep the organizer who no longer takes part', async () => {
      const removed = santa.users.find(user => user.attendeeId === event.attendees.find(a => a.isCreator())?.id)!;

      await useCase.execute({
        currentUser: toCurrentUser(creator),
        secretSantaId: santa.id,
        secretSantaUserId: removed.id,
      });

      expect(secretSantaUserRepository.delete).toHaveBeenCalledWith(removed, expect.anything());
      expect(attendeeRepository.delete).not.toHaveBeenCalled();
      expect(secretSantaRepository.save).not.toHaveBeenCalled();
    });
  });
});
