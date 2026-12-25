import type { AttendeeId, EventId, UserId } from '@wishlist/common';
import type { Notifier } from '../../../notification/application/notifier';

import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { SecretSantaCancelledEvent } from '../../domain/event/secret-santa-cancelled.event';
import { SecretSantaCancelledHandler } from './secret-santa-cancelled.handler';
import { describe, expect, it } from 'bun:test';

describe('SecretSantaCancelledHandler', () => {
  const notifier = createMock<Notifier>();
  const handler = new SecretSantaCancelledHandler(notifier, createFrontendRoutes());

  it.each([
    [true, 'https://app.test/secret-santas/e1'],
    [false, 'https://app.test/events/e1'],
  ])(
    'should tell each attendee, with a link to the page of the Secret Santa (standalone: %p)',
    async (isStandalone, link) => {
      const lea = { attendeeId: 'a1' as AttendeeId, email: 'lea@test.fr', userId: 'lea' as UserId };
      const tom = { attendeeId: 'a2' as AttendeeId, email: 'tom@test.fr' };

      await handler.handle(
        new SecretSantaCancelledEvent({
          eventId: 'e1' as EventId,
          eventTitle: 'Noël',
          organizers: ['Marie Dupont'],
          isStandalone,
          attendees: [lea, tom],
        }),
      );

      const notifications = notifier.notify.mock.calls.map(([notification]) => notification);
      expect(notifications.map(({ recipient }) => recipient)).toEqual([
        { email: 'lea@test.fr', userId: lea.userId },
        {
          email: 'tom@test.fr',
          guest: { attendeeId: tom.attendeeId, invitedBy: ['Marie Dupont'], eventTitle: 'Noël' },
        },
      ]);
      for (const { mail, push } of notifications) {
        expect(mail.context).toEqual({ eventTitle: 'Noël', eventUrl: link });
        expect(push.url).toBe(link);
      }
    },
  );
});
