import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { EventRepository } from '../../../event/domain/repository/event.repository';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { uuid, type WishlistId } from '@wishlist/common';
import { ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';
import { OpenMySecretSantaWishlistUseCase } from './open-my-secret-santa-wishlist.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('OpenMySecretSantaWishlistUseCase', () => {
  const eventRepository = createMock<EventRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const userRepository = createMock<UserRepository>();
  const transactionManager = createMock<TransactionManager>();

  const organizer = new UserBuilder().withEmail('organizer@test.fr').build();
  const user = new UserBuilder().withEmail('user@test.fr').build();
  const event = new EventBuilder().withCreator(organizer).withAttendee(user).asStandaloneSecretSanta().build();
  const participant = new SecretSantaUserBuilder().build();
  const newWishlistId = uuid() as WishlistId;

  let useCase: OpenMySecretSantaWishlistUseCase;

  beforeEach(() => {
    mock.clearAllMocks();

    eventRepository.findByIdOrFail.mockResolvedValue(event);
    secretSantaUserRepository.findParticipantForEvent.mockResolvedValue(participant);
    userRepository.findByIdOrFail.mockResolvedValue(user);
    wishlistRepository.findByEvent.mockResolvedValue([]);
    wishlistRepository.newId.mockReturnValue(newWishlistId);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new OpenMySecretSantaWishlistUseCase(
      eventRepository,
      secretSantaUserRepository,
      wishlistRepository,
      userRepository,
      transactionManager,
    );
  });

  const execute = () => useCase.execute({ currentUser: toCurrentUser(user), eventId: event.id });

  it('should reject someone who does not take part', async () => {
    secretSantaUserRepository.findParticipantForEvent.mockResolvedValueOnce(undefined);

    await expect(execute()).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should reject the secret santa of an event, whose lists are made by hand', async () => {
    eventRepository.findByIdOrFail.mockResolvedValueOnce(
      new EventBuilder().withCreator(organizer).withAttendee(user).build(),
    );

    await expect(execute()).rejects.toThrow(ForbiddenException);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should create a list in surprise mode the first time, once the participant is locked', async () => {
    const wishlist = await execute();

    expect(wishlist).toMatchObject({
      id: newWishlistId,
      title: `Liste de ${user.firstName}`,
      ownerId: user.id,
      eventIds: [event.id],
      mode: WishlistMode.SURPRISE,
      isPublic: false,
    });
    expect(secretSantaUserRepository.lock).toHaveBeenCalledWith(participant.id, expect.anything());
    expect(wishlistRepository.save).toHaveBeenCalledWith(wishlist, expect.anything());
  });

  it('should give the same list the next times', async () => {
    const own = new WishlistBuilder().withOwner(user).withEventIds([event.id]).withMode(WishlistMode.SURPRISE).build();
    wishlistRepository.findByEvent.mockResolvedValueOnce([
      new WishlistBuilder().withOwner(organizer).withEventIds([event.id]).build(),
      own,
    ]);

    expect(await execute()).toBe(own);
    expect(wishlistRepository.save).not.toHaveBeenCalled();
  });

  it('should not take a list made for someone else as the list of the participant', async () => {
    wishlistRepository.findByEvent.mockResolvedValueOnce([
      new WishlistBuilder().withOwner(user).withEventIds([event.id]).withMode(WishlistMode.SHARED).build(),
    ]);

    expect(await execute()).toMatchObject({ id: newWishlistId, mode: WishlistMode.SURPRISE });
  });
});
