import type { AttendeeId, EventId, UserId } from '@wishlist/common';
import type { Notifier } from '../../../notification/application/notifier';

import { times } from 'lodash';

import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { SecretSantaStartedEvent } from '../../domain/event/secret-santa-started.event';
import { SecretSantaStartedHandler } from './secret-santa-started.handler';
import { describe, expect, it } from 'bun:test';

type EventProps = ConstructorParameters<typeof SecretSantaStartedEvent>[0];

const withAccount = {
  attendeeId: 'a1' as AttendeeId,
  email: 'lea@test.fr',
  userId: 'lea' as UserId,
  revealToken: 'lea-token',
};
const withoutAccount = { attendeeId: 'a2' as AttendeeId, email: 'tom@test.fr', revealToken: 'tom-token' };

describe('SecretSantaStartedHandler', () => {
  const notifier = createMock<Notifier>();
  const handler = new SecretSantaStartedHandler(notifier, createFrontendRoutes());

  const handle = async (props: Partial<EventProps>) => {
    await handler.handle(
      new SecretSantaStartedEvent({
        eventId: 'e1' as EventId,
        eventTitle: 'Noël',
        organizers: ['Marie Dupont'],
        isStandalone: true,
        drawns: [withAccount],
        ...props,
      }),
    );
    return notifier.notify.mock.calls.map(([notification]) => notification);
  };

  it.each([
    ['their own Secret Santa', true, 'https://app.test/secret-santas/e1'],
    ['the event of the Secret Santa', false, 'https://app.test/events/e1'],
  ])('should link the participants with an account to %s', async (_, isStandalone, link) => {
    const [notification] = await handle({ isStandalone });

    expect(notification?.recipient).toEqual({ email: 'lea@test.fr', userId: withAccount.userId });
    expect(notification?.mail.context).toMatchObject({ eventTitle: 'Noël', eventUrl: link, isStandalone });
    expect(notification?.push.url).toBe(link);
  });

  it.each([true, false])('should give the others a link that needs no account (standalone: %p)', async isStandalone => {
    const [notification] = await handle({ isStandalone, drawns: [withoutAccount] });

    expect(notification?.recipient).toEqual({
      email: 'tom@test.fr',
      guest: { attendeeId: withoutAccount.attendeeId, invitedBy: ['Marie Dupont'], eventTitle: 'Noël' },
    });
    expect(notification?.mail.context).toMatchObject({ eventUrl: 'https://app.test/secret-santas/draw/tom-token' });
  });

  it('should give the budget and the note of the organizer', async () => {
    const [notification] = await handle({ budget: 20, description: 'Fait main' });

    expect(notification?.mail.context).toMatchObject({
      budget: expect.stringMatching(/^20,00\s€$/),
      description: 'Fait main',
    });
  });

  it('should tell every participant, each one alone', async () => {
    const drawns = times(23, index => ({
      attendeeId: `a${index}` as AttendeeId,
      email: `guest${index}@test.fr`,
      revealToken: `token${index}`,
    }));

    const notifications = await handle({ drawns });

    expect(notifications.map(({ recipient }) => recipient.email)).toEqual(drawns.map(({ email }) => email));
  });
});
