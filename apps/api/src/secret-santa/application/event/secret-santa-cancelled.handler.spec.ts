import type { EventId, UserId } from '@wishlist/common';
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
      const attendees = [{ email: 'lea@test.fr', userId: 'lea' as UserId }, { email: 'tom@test.fr' }];

      await handler.handle(
        new SecretSantaCancelledEvent({ eventId: 'e1' as EventId, eventTitle: 'Noël', isStandalone, attendees }),
      );

      const notifications = notifier.notify.mock.calls.map(([notification]) => notification);
      expect(notifications.map(({ recipient }) => recipient.email)).toEqual(['lea@test.fr', 'tom@test.fr']);
      for (const { mail, push } of notifications) {
        expect(mail.context).toEqual({ eventTitle: 'Noël', eventUrl: link });
        expect(push.url).toBe(link);
      }
    },
  );
});
