import type { Notifier } from '../../../notification/application/notifier';

import { DateTime } from 'luxon';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { EventAttendeeBuilder } from '../../../../test-utils/builders/event-attendee.builder';
import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { AttendeeRemindedEvent } from '../../domain/event/attendee-reminded.event';
import { AttendeeRemindedHandler } from './attendee-reminded.handler';
import { describe, expect, it } from 'bun:test';

describe('AttendeeRemindedHandler', () => {
  const notifier = createMock<Notifier>();
  const handler = new AttendeeRemindedHandler(notifier, createFrontendRoutes());

  const event = new EventBuilder()
    .withTitle('Noël')
    .withCreator(new UserBuilder().withName({ firstName: 'Marie', lastName: 'Dupont' }).build())
    .withEventDate(DateTime.now().plus({ days: 3 }).toJSDate())
    .build();
  const withAccount = new EventAttendeeBuilder().withUser(new UserBuilder().withEmail('lea@test.fr').build()).build();
  const withoutAccount = new EventAttendeeBuilder().withPendingEmail('tom@test.fr').build();

  it.each([
    ['someone with an account to the event', withAccount, 'lea@test.fr', true, `https://app.test/events/${event.id}`],
    ['the others to the registration', withoutAccount, 'tom@test.fr', false, 'https://app.test/register'],
  ])('should link %s', async (_, attendee, email, hasAccount, url) => {
    await handler.handle(new AttendeeRemindedEvent({ event, attendee, remindedBy: new UserBuilder().build() }));

    const notification = notifier.notify.mock.calls[0]?.[0];
    expect(notification?.recipient.email).toBe(email);
    expect(notification?.mail.context).toMatchObject({ eventTitle: 'Noël', daysLeft: 3, hasAccount, url });
    expect(notification?.push.url).toBe(url);
  });

  it('should tell someone without an account who may have entered their address', async () => {
    await handler.handle(
      new AttendeeRemindedEvent({ event, attendee: withoutAccount, remindedBy: new UserBuilder().build() }),
    );

    expect(notifier.notify.mock.calls[0]?.[0].recipient).toEqual({
      email: 'tom@test.fr',
      guest: { attendeeId: withoutAccount.id, invitedBy: ['Marie Dupont'], eventTitle: 'Noël' },
    });
  });
});
