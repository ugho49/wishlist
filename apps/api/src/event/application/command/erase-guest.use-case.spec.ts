import type { BucketService } from '../../../core/bucket/bucket.service';
import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { WishlistItemRepository } from '../../../item/domain/wishlist-item.repository';
import type { SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../../secret-santa/domain/repository/secret-santa-user.repository';
import type { WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';
import type { GuestLink } from '../guest-link';

import { NotFoundException } from '@znight/http';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { SecretSanta } from '../../../secret-santa/domain/model/secret-santa.model';
import { Event } from '../../domain/model/event.model';
import { EventDeparture } from '../event-departure';
import { EraseGuestUseCase } from './erase-guest.use-case';
import { beforeEach, describe, expect, it } from 'bun:test';

describe('EraseGuestUseCase', () => {
  const guestLink = createMock<GuestLink>();
  const eventRepository = createMock<EventRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const secretSantaUserRepository = createMock<SecretSantaUserRepository>();
  const transactionManager = createMock<TransactionManager>();
  const tx = {} as never;

  const useCase = new EraseGuestUseCase(
    guestLink,
    attendeeRepository,
    new EventDeparture(
      eventRepository,
      attendeeRepository,
      secretSantaRepository,
      secretSantaUserRepository,
      createMock<WishlistRepository>(),
      createMock<WishlistItemRepository>(),
      createMock<BucketService>(),
    ),
    transactionManager,
  );

  const guestOf = (event: Event) => event.attendees.find(({ pendingEmail }) => pendingEmail === 'tom@test.fr')!;
  const invited = (events: Event[], secretSantas: SecretSanta[] = []) => {
    attendeeRepository.findByPendingEmail.mockResolvedValue(events.map(guestOf));
    eventRepository.lockByIdOrFail.mockImplementation(id => Promise.resolve(events.find(event => event.id === id)!));
    secretSantaRepository.findByEventIds.mockResolvedValue(secretSantas);
    secretSantaRepository.lockByIdOrFail.mockImplementation(id =>
      Promise.resolve(secretSantas.find(secretSanta => secretSanta.id === id)!),
    );
  };
  const secretSantaOf = (event: Event) =>
    new SecretSantaBuilder()
      .withEventId(event.id)
      .withUsers(event.attendees.map(({ id }) => new SecretSantaUserBuilder().withAttendeeId(id).build()));

  beforeEach(() => {
    guestLink.openOrFail.mockResolvedValue('tom@test.fr');
    transactionManager.runInTransaction.mockImplementation(fn => fn(tx));
  });

  it('should remove the address from every event it was entered in', async () => {
    const events = [
      new EventBuilder().withPendingAttendee('tom@test.fr').build(),
      new EventBuilder().withPendingAttendee('tom@test.fr').withPendingAttendee('zoe@test.fr').build(),
    ];
    invited(events);

    await useCase.execute({ token: 'token' });

    expect(attendeeRepository.findByPendingEmail).toHaveBeenCalledWith('tom@test.fr', tx);
    expect(attendeeRepository.delete.mock.calls.map(([id]) => id).sort()).toEqual(
      events.map(event => guestOf(event).id).sort(),
    );
    expect(eventRepository.delete).not.toHaveBeenCalled();
  });

  it('should take them out of a Secret Santa that is not drawn yet', async () => {
    const event = new EventBuilder().withPendingAttendee('tom@test.fr').build();
    const secretSanta = secretSantaOf(event).build();
    invited([event], [secretSanta]);

    await useCase.execute({ token: 'token' });

    const participation = secretSanta.users.find(({ attendeeId }) => attendeeId === guestOf(event).id);
    expect(secretSantaUserRepository.delete.mock.calls).toEqual([[participation!, tx]]);
    expect(attendeeRepository.delete).toHaveBeenCalledWith(guestOf(event).id, tx);
  });

  it('should keep their place, without their address, in a draw already made', async () => {
    const event = new EventBuilder().withPendingAttendee('tom@test.fr').build();
    invited([event], [secretSantaOf(event).started().build()]);

    await useCase.execute({ token: 'token' });

    const saved = attendeeRepository.save.mock.calls[0]?.[0];
    expect(saved).toMatchObject({ id: guestOf(event).id, pendingEmail: undefined, leftAt: expect.any(Date) });
    expect(attendeeRepository.delete).not.toHaveBeenCalled();
    expect(secretSantaUserRepository.saveAll.mock.calls[0]?.[0][0]?.revealToken).toBeUndefined();
  });

  it('should delete an event that was only kept for their draw', async () => {
    const event = new EventBuilder().withPendingAttendee('tom@test.fr').build();
    const abandoned = new Event({
      ...event,
      attendees: event.attendees.map(attendee => (attendee.pendingEmail ? attendee : attendee.leave(new Date()))),
    });
    const secretSanta = secretSantaOf(event).started().build();
    invited([abandoned], [secretSanta]);

    await useCase.execute({ token: 'token' });

    expect(secretSantaRepository.delete).toHaveBeenCalledWith(secretSanta.id, tx);
    expect(eventRepository.delete).toHaveBeenCalledWith(event.id, tx);
  });

  it('should leave alone someone who signed up in the meantime', async () => {
    const event = new EventBuilder().withPendingAttendee('tom@test.fr').build();
    invited([event]);
    eventRepository.lockByIdOrFail.mockResolvedValue(new EventBuilder().build());

    await useCase.execute({ token: 'token' });

    expect(attendeeRepository.delete).not.toHaveBeenCalled();
    expect(attendeeRepository.save).not.toHaveBeenCalled();
  });

  it('should refuse a link that no longer opens', async () => {
    guestLink.openOrFail.mockRejectedValue(new NotFoundException('Invitation not found'));

    await expect(useCase.execute({ token: 'token' })).rejects.toThrow(NotFoundException);
    expect(transactionManager.runInTransaction).not.toHaveBeenCalled();
  });
});
