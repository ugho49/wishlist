import type { BucketService } from '../../../core/bucket/bucket.service';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistItemRepository } from '../../../item/domain/wishlist-item.repository';
import type { SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../../secret-santa/domain/repository/secret-santa-user.repository';
import type { WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createMock } from '../../../../test-utils/mocks';
import { SecretSanta } from '../../../secret-santa/domain/model/secret-santa.model';
import { User } from '../../../user/domain/model/user.model';
import { Event } from '../../domain/model/event.model';
import { EventDeparture } from '../event-departure';
import { DeleteEventUseCase } from './delete-event.use-case';
import { beforeEach, describe, expect, it } from 'bun:test';

describe('DeleteEventUseCase', () => {
  const eventRepository = createMock<EventRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const transactionManager = createMock<TransactionManager>();
  const tx = {} as never;

  const useCase = new DeleteEventUseCase(
    new EventDeparture(
      eventRepository,
      createMock<EventAttendeeRepository>(),
      secretSantaRepository,
      createMock<SecretSantaUserRepository>(),
      wishlistRepository,
      createMock<WishlistItemRepository>(),
      createMock<BucketService>(),
    ),
    wishlistRepository,
    transactionManager,
  );

  let creator: User;
  let event: Event;

  const withEvent = (existing: Event, secretSanta?: SecretSanta) => {
    event = existing;
    eventRepository.lockByIdOrFail.mockResolvedValue(existing);
    secretSantaRepository.findByEventIds.mockResolvedValue(secretSanta ? [secretSanta] : []);
    if (secretSanta) secretSantaRepository.lockByIdOrFail.mockResolvedValue(secretSanta);
  };

  beforeEach(() => {
    creator = new UserBuilder().withEmail('creator@test.fr').build();
    withEvent(new EventBuilder().withCreator(creator).build());
    wishlistRepository.findByEvent.mockResolvedValue([]);
    transactionManager.runInTransaction.mockImplementation(async fn => fn(tx));
  });

  it('should reject when the current user cannot edit the event', async () => {
    const stranger = new UserBuilder().withEmail('stranger@test.fr').build();

    await expect(useCase.execute({ currentUser: toCurrentUser(stranger), eventId: event.id })).rejects.toThrow(
      ForbiddenException,
    );
    expect(eventRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject when the event still has wishlists', async () => {
    wishlistRepository.findByEvent.mockResolvedValueOnce([
      new WishlistBuilder().withOwner(creator).withEventIds([event.id]).build(),
    ]);

    await expect(useCase.execute({ currentUser: toCurrentUser(creator), eventId: event.id })).rejects.toMatchObject({
      code: 'EVENT_HAS_WISHLISTS',
    });
    expect(eventRepository.delete).not.toHaveBeenCalled();
  });

  it('should delete the event', async () => {
    await useCase.execute({ currentUser: toCurrentUser(creator), eventId: event.id });

    expect(secretSantaRepository.delete).not.toHaveBeenCalled();
    expect(eventRepository.delete).toHaveBeenCalledWith(event.id, tx);
  });

  it('should delete a secret santa not drawn yet with its event', async () => {
    const secretSanta = new SecretSantaBuilder().withEventId(event.id).build();
    withEvent(event, secretSanta);

    await useCase.execute({ currentUser: toCurrentUser(creator), eventId: event.id });

    expect(secretSantaRepository.delete).toHaveBeenCalledWith(secretSanta.id, tx);
    expect(eventRepository.delete).toHaveBeenCalledWith(event.id, tx);
  });

  it('should reject while the participants of a draw prepare their gift', async () => {
    withEvent(event, new SecretSantaBuilder().withEventId(event.id).started().build());

    await expect(useCase.execute({ currentUser: toCurrentUser(creator), eventId: event.id })).rejects.toMatchObject({
      code: 'EVENT_HAS_STARTED_SECRET_SANTA',
    });
    expect(secretSantaRepository.delete).not.toHaveBeenCalled();
    expect(eventRepository.delete).not.toHaveBeenCalled();
  });

  it('should delete a past event with its draw', async () => {
    const pastEvent = new EventBuilder().withCreator(creator).finished().build();
    const secretSanta = new SecretSantaBuilder().withEventId(pastEvent.id).started().build();
    withEvent(pastEvent, secretSanta);

    await useCase.execute({ currentUser: toCurrentUser(creator), eventId: pastEvent.id });

    expect(secretSantaRepository.delete).toHaveBeenCalledWith(secretSanta.id, tx);
    expect(eventRepository.delete).toHaveBeenCalledWith(pastEvent.id, tx);
  });
});
