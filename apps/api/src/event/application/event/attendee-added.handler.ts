import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';
import { DateTime } from 'luxon';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailService } from '../../../core/mail/mail.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { Notifier } from '../../../notification/application/notifier';
import { NotificationType } from '../../../notification/domain/notification-type.enum';
import { type User } from '../../../user/domain/model/user.model';
import { AttendeeAddedEvent } from '../../domain/event/attendee-added.event';
import { Event } from '../../domain/model/event.model';
import { type EventAttendee } from '../../domain/model/event-attendee.model';

const SUBJECT = 'Vous participez à un nouvel événement';

export class AttendeeAddedHandler {
  private readonly logger = getLogger(AttendeeAddedHandler.name);

  constructor(
    private readonly mailService: MailService,
    private readonly notifier: Notifier,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(event: AttendeeAddedEvent): Promise<void> {
    this.logger.info('Attendee added event received', { event });

    const invitedBy = `${event.invitedBy.firstName} ${event.invitedBy.lastName}`;

    try {
      if (event.event.isStandaloneSecretSanta()) {
        await this.notifySecretSantaParticipant({ attendee: event.newAttendee, event: event.event, invitedBy });
      } else if (event.newAttendee.user) {
        await this.notifyExistingUser({ user: event.newAttendee.user, event: event.event, invitedBy });
      } else {
        await this.sendEmailForNotExistingAttendee({
          email: event.newAttendee.getEmail(),
          event: event.event,
          invitedBy,
        });
      }
    } catch (e) {
      this.logger.error('Fail to notify new attendee', { error: e });
    }
  }

  /** The invitation page is public: the same link works with and without an account. */
  private async notifySecretSantaParticipant(params: {
    attendee: EventAttendee;
    event: Event;
    invitedBy: string;
  }): Promise<void> {
    const { attendee, event, invitedBy } = params;
    const url = event.shareToken
      ? this.frontendRoutes.routes.secretSanta.join(event.shareToken)
      : this.frontendRoutes.routes.secretSanta.byEventId(event.id);

    await this.notifier.notify({
      type: NotificationType.ADDED_TO_EVENT,
      recipient: { email: attendee.getEmail(), userId: attendee.user?.id },
      mail: {
        subject: `${invitedBy} vous invite à son Secret Santa`,
        template: MailTemplate.SECRET_SANTA_INVITATION,
        context: {
          title: event.title,
          date: DateTime.fromJSDate(event.eventDate).setLocale('fr').toLocaleString(DateTime.DATE_HUGE),
          url,
          invitedBy,
        },
      },
      push: {
        title: 'Nouveau Secret Santa 🎅',
        body: `${invitedBy} vous a ajouté à « ${event.title} ».`,
        url,
        tag: `event-${event.id}`,
      },
    });
  }

  private async notifyExistingUser(params: { user: User; event: Event; invitedBy: string }): Promise<void> {
    const eventUrl = this.frontendRoutes.routes.event.byId(params.event.id);

    await this.notifier.notify({
      type: NotificationType.ADDED_TO_EVENT,
      recipient: { email: params.user.email, userId: params.user.id },
      mail: {
        subject: SUBJECT,
        template: MailTemplate.ADDED_TO_EVENT,
        context: { eventTitle: params.event.title, eventUrl, invitedBy: params.invitedBy },
      },
      push: {
        title: 'Nouvel événement 🎉',
        body: `${params.invitedBy} vous a ajouté à « ${params.event.title} ».`,
        url: eventUrl,
        tag: `event-${params.event.id}`,
      },
    });
  }

  /** Without an account there is no preference nor device: the invitation to register goes by email. */
  private async sendEmailForNotExistingAttendee(params: {
    email: string;
    event: Event;
    invitedBy: string;
  }): Promise<void> {
    await this.mailService.sendMail({
      to: params.email,
      subject: SUBJECT,
      template: MailTemplate.ADDED_TO_EVENT_NEW_USER,
      context: {
        eventTitle: params.event.title,
        registerUrl: this.frontendRoutes.routes.user.register(),
        invitedBy: params.invitedBy,
      },
    });
  }
}
