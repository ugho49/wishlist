import type { BucketService } from '../../../core/bucket/bucket.service';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../../event/domain/repository/event-attendee.repository';
import type { WishlistItemRepository } from '../../../item/domain/wishlist-item.repository';
import type { WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { ForbiddenException } from '@znight/http';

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
import { DeleteSecretSantaUseCase } from './delete-secret-santa.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('DeleteSecretSantaUseCase', () => {
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const eventRepository = createMock<EventRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const itemRepository = createMock<WishlistItemRepository>();
  const bucketService = createMock<BucketService>();
  const transactionManager = createMock<TransactionManager>();

  let useCase: DeleteSecretSantaUseCase;
  let creator: User;
  let participant: User;
  let event: Event;
  let santa: SecretSanta;

  beforeEach(() => {
    mock.clearAllMocks();

    creator = new UserBuilder().withEmail('creator@test.fr').build();
    participant = new UserBuilder().withEmail('participant@test.fr').build();
    event = new EventBuilder().withCreator(creator).withAttendee(participant).build();
    const users = event.attendees.map(a => new SecretSantaUserBuilder().withAttendeeId(a.id).build());
    santa = new SecretSantaBuilder().withEventId(event.id).withUsers(users).build();

    secretSantaRepository.lockByIdOrFail.mockResolvedValue(santa);
    eventRepository.lockByIdOrFail.mockResolvedValue(event);

    wishlistRepository.findByEvent.mockResolvedValue([]);
    itemRepository.findByWishlistIds.mockResolvedValue([]);

    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new DeleteSecretSantaUseCase(
      secretSantaRepository,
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
    await expect(useCase.execute({ currentUser: toCurrentUser(participant), secretSantaId: santa.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(secretSantaRepository.delete).not.toHaveBeenCalled();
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
      useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id }),
    ).rejects.toMatchObject({ code: 'SECRET_SANTA_ALREADY_STARTED' });
    expect(secretSantaRepository.delete).not.toHaveBeenCalled();
  });

  it('should delete the secret santa', async () => {
    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(secretSantaRepository.delete).toHaveBeenCalledWith(santa.id, expect.anything());
    expect(eventRepository.delete).not.toHaveBeenCalled();
  });

  it('should delete the event of a standalone secret santa with it', async () => {
    const container = new EventBuilder().withCreator(creator).asStandaloneSecretSanta().build();
    eventRepository.lockByIdOrFail.mockResolvedValueOnce(container);

    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(secretSantaRepository.delete).toHaveBeenCalledWith(santa.id, expect.anything());
    expect(eventRepository.delete).toHaveBeenCalledWith(container.id, expect.anything());
  });

  it('should delete the lists never filled of a standalone secret santa, and keep the others', async () => {
    const container = new EventBuilder()
      .withCreator(creator)
      .withAttendee(participant)
      .asStandaloneSecretSanta()
      .build();
    const emptyList = new WishlistBuilder().withOwner(creator).withEventIds([container.id]).build();
    const filledList = new WishlistBuilder().withOwner(participant).withEventIds([container.id]).build();
    const publicList = new WishlistBuilder().withOwner(participant).withEventIds([container.id]).asPublic().build();
    eventRepository.lockByIdOrFail.mockResolvedValueOnce(container);
    wishlistRepository.findByEvent.mockResolvedValueOnce([emptyList, filledList, publicList]);
    wishlistRepository.lockByIds.mockResolvedValueOnce([emptyList, filledList, publicList]);
    itemRepository.findByWishlistIds.mockResolvedValueOnce([
      new WishlistItemBuilder().withWishlistId(filledList.id).build(),
    ]);

    await useCase.execute({ currentUser: toCurrentUser(creator), secretSantaId: santa.id });

    expect(wishlistRepository.delete.mock.calls.map(([id]) => id)).toEqual([emptyList.id]);
    expect(wishlistRepository.save.mock.calls.map(([wishlist]) => [wishlist.id, wishlist.eventIds])).toEqual([
      [filledList.id, []],
      [publicList.id, []],
    ]);
  });
});
