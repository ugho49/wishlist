import type { MailService } from '../../../core/mail/mail.service';
import type { Notifier } from '../../../notification/application/notifier';
import type { Event } from '../../domain/model/event.model';

import { EventBuilder } from '../../../../test-utils/builders/event.builder';
import { EventAttendeeBuilder } from '../../../../test-utils/builders/event-attendee.builder';
import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { MailTemplate } from '../../../core/mail/mail.type';
import { AttendeeAddedEvent } from '../../domain/event/attendee-added.event';
import { AttendeeAddedHandler } from './attendee-added.handler';
import { describe, expect, it } from 'bun:test';

describe('AttendeeAddedHandler', () => {
  const mailService = createMock<MailService>();
  const notifier = createMock<Notifier>();
  const handler = new AttendeeAddedHandler(mailService, notifier, createFrontendRoutes());

  const event = new EventBuilder().withTitle('Noël').build();
  const user = new UserBuilder().withEmail('lea@test.fr').build();
  const pending = new EventAttendeeBuilder().withPendingEmail('tom@test.fr').build();

  const add = (newAttendee = pending, to: Event = event) =>
    handler.handle(new AttendeeAddedEvent({ event: to, newAttendee, invitedBy: new UserBuilder().build() }));

  it('should link someone with an account to the event', async () => {
    await add(new EventAttendeeBuilder().withUser(user).build());

    const notification = notifier.notify.mock.calls[0]?.[0];
    const link = `https://app.test/events/${event.id}`;
    expect(notification?.recipient).toEqual({ email: 'lea@test.fr', userId: user.id });
    expect(notification?.mail).toMatchObject({ template: MailTemplate.ADDED_TO_EVENT, context: { eventUrl: link } });
    expect(notification?.push.url).toBe(link);
    expect(mailService.sendMail).not.toHaveBeenCalled();
  });

  it('should invite someone without an account to register', async () => {
    await add();

    expect(mailService.sendMail.mock.calls[0]?.[0]).toMatchObject({
      to: 'tom@test.fr',
      template: MailTemplate.ADDED_TO_EVENT_NEW_USER,
      context: { eventTitle: 'Noël', registerUrl: 'https://app.test/register' },
    });
    expect(notifier.notify).not.toHaveBeenCalled();
  });

  it('should say nothing about a standalone Secret Santa before the draw', async () => {
    await add(pending, new EventBuilder().asStandaloneSecretSanta().build());

    expect(mailService.sendMail).not.toHaveBeenCalled();
    expect(notifier.notify).not.toHaveBeenCalled();
  });
});
