import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';
import { DateTime } from 'luxon';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { attendeeRecipient, Notifier } from '../../../notification/application/notifier';
import { NotificationType } from '../../../notification/domain/notification-type.enum';
import { AttendeeRemindedEvent } from '../../domain/event/attendee-reminded.event';

function whenLabel(daysLeft: number): string {
  if (daysLeft === 0) return "c'est aujourd'hui";
  if (daysLeft === 1) return "c'est demain";
  return `plus que ${daysLeft} jours`;
}

export class AttendeeRemindedHandler {
  private readonly logger = getLogger(AttendeeRemindedHandler.name);

  constructor(
    private readonly notifier: Notifier,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(event: AttendeeRemindedEvent): Promise<void> {
    const { attendee, remindedBy } = event;
    this.logger.info('Attendee reminded event received', { eventId: event.event.id, attendeeId: attendee.id });

    const hasAccount = attendee.isLinkedToUser();
    const daysLeft = Math.max(
      0,
      Math.round(
        DateTime.fromJSDate(event.event.eventDate).startOf('day').diff(DateTime.now().startOf('day'), 'days').days,
      ),
    );
    const remindedByName = `${remindedBy.firstName} ${remindedBy.lastName}`;
    const url = hasAccount
      ? this.frontendRoutes.routes.event.byId(event.event.id)
      : this.frontendRoutes.routes.user.register();

    try {
      await this.notifier.notify({
        type: NotificationType.WISHLIST_REMINDER,
        recipient: attendeeRecipient(
          { attendeeId: attendee.id, email: attendee.getEmail(), userId: attendee.user?.id },
          { title: event.event.title, organizers: event.event.organizerNames() },
        ),
        mail: {
          subject: `N'oubliez pas votre liste pour ${event.event.title}`,
          template: MailTemplate.WISHLIST_REMINDER,
          // A retried job must not send the same reminder twice.
          idempotencyKey: `wishlist-reminder/${attendee.id}/${attendee.lastRemindedAt?.toISOString()}`,
          context: {
            eventTitle: event.event.title,
            remindedBy: remindedByName,
            daysLeft,
            url,
            hasAccount,
          },
        },
        push: {
          title: `Votre liste pour « ${event.event.title} »`,
          body: `${remindedByName} attend votre liste, ${whenLabel(daysLeft)} ! Ajoutez vos idées de cadeaux.`,
          url,
          tag: `wishlist-reminder-${event.event.id}`,
        },
      });
    } catch (e) {
      this.logger.error('Fail to send wishlist reminder', { error: e });
    }
  }
}
