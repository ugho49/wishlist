import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { attendeeRecipient, Notifier } from '../../../notification/application/notifier';
import { NotificationType } from '../../../notification/domain/notification-type.enum';
import { SecretSantaCancelledEvent } from '../../domain/event/secret-santa-cancelled.event';

export class SecretSantaCancelledHandler {
  private readonly logger = getLogger(SecretSantaCancelledHandler.name);

  constructor(
    private readonly notifier: Notifier,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(params: SecretSantaCancelledEvent) {
    this.logger.info('Secret santa cancelled event received', { eventId: params.eventId });
    const { eventTitle, eventId, organizers, attendees, isStandalone } = params;
    const { routes } = this.frontendRoutes;
    const eventUrl = isStandalone ? routes.secretSanta.byEventId(eventId) : routes.event.byId(eventId);

    // One notification per attendee: each one chose their own channel, and nobody sees the others' email.
    this.logger.info('Notifying attendees...', { eventId, count: attendees.length });
    await Promise.all(
      attendees.map(attendee =>
        this.notifier.notify({
          type: NotificationType.SECRET_SANTA,
          recipient: attendeeRecipient(attendee, { title: eventTitle, organizers }),
          mail: {
            subject: 'Le Secret Santa est annulé',
            template: MailTemplate.SECRET_SANTA_CANCEL,
            context: { eventTitle, eventUrl },
          },
          push: {
            title: 'Secret Santa annulé',
            body: `Le tirage au sort de « ${eventTitle} » a été annulé. Un nouveau tirage pourra être lancé.`,
            url: eventUrl,
            tag: `secret-santa-${eventId}`,
          },
        }),
      ),
    );
  }
}
