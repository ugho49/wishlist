import type { SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import type { Event } from '../../domain/model/event.model';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';
import type { GuestLink } from '../guest-link';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { GetGuestInvitationsUseCase } from './get-guest-invitations.use-case';
import { beforeEach, describe, expect, it } from 'bun:test';

describe('GetGuestInvitationsUseCase', () => {
  const guestLink = createMock<GuestLink>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const eventRepository = createMock<EventRepository>();
  const secretSantaRepository = createMock<SecretSantaRepository>();
  const useCase = new GetGuestInvitationsUseCase(guestLink, attendeeRepository, eventRepository, secretSantaRepository);

  const anEvent = () => new EventBuilder().withPendingAttendee('tom@test.fr');
  const invited = (events: Event[]) => {
    attendeeRepository.findByPendingEmail.mockResolvedValue(
      events.flatMap(event => event.attendees.filter(({ pendingEmail }) => pendingEmail === 'tom@test.fr')),
    );
    eventRepository.findByIds.mockResolvedValue(events);
  };
  const secretSantaOf = (event: Event, attendees = event.attendees) =>
    new SecretSantaBuilder()
      .withEventId(event.id)
      .withUsers(attendees.map(({ id }) => new SecretSantaUserBuilder().withAttendeeId(id).build()));

  beforeEach(() => {
    guestLink.openOrFail.mockResolvedValue('tom@test.fr');
    secretSantaRepository.findByEventIds.mockResolvedValue([]);
  });

  it('should list the events that hold the address, the earliest first', async () => {
    const newYear = anEvent().withTitle('Nouvel an').withEventDate(new Date('2099-12-31')).build();
    const christmas = anEvent().withTitle('Noël').withEventDate(new Date('2099-12-24')).build();
    invited([newYear, christmas]);

    expect(await useCase.execute({ token: 'token' })).toEqual([
      { eventTitle: 'Noël', eventDate: christmas.eventDate, hasRunningDraw: false },
      { eventTitle: 'Nouvel an', eventDate: newYear.eventDate, hasRunningDraw: false },
    ]);
    expect(attendeeRepository.findByPendingEmail).toHaveBeenCalledWith('tom@test.fr');
  });

  it.each([
    ['a draw they still have to open', anEvent().build(), true, true],
    ['a Secret Santa that is not drawn yet', anEvent().build(), false, false],
    ['the draw of a past event', anEvent().finished().build(), true, false],
  ])('should tell about %s', async (_, event, started, hasRunningDraw) => {
    invited([event]);
    const secretSanta = started ? secretSantaOf(event).started() : secretSantaOf(event);
    secretSantaRepository.findByEventIds.mockResolvedValue([secretSanta.build()]);

    expect(await useCase.execute({ token: 'token' })).toMatchObject([{ hasRunningDraw }]);
  });

  it('should say nothing about a draw they do not take part in', async () => {
    const event = anEvent().build();
    const others = event.attendees.filter(({ pendingEmail }) => !pendingEmail);
    invited([event]);
    secretSantaRepository.findByEventIds.mockResolvedValue([secretSantaOf(event, others).started().build()]);

    expect(await useCase.execute({ token: 'token' })).toMatchObject([{ hasRunningDraw: false }]);
  });
});
