import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailService } from '../../../core/mail/mail.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { MailFooters } from '../../../notification/application/mail-footers';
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
    private readonly mailFooters: MailFooters,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(event: AttendeeAddedEvent): Promise<void> {
    this.logger.info('Attendee added event received', { event });

    // The participants of a standalone Secret Santa only hear from it at the draw
    if (event.event.isStandaloneSecretSanta()) return;

    const invitedBy = `${event.invitedBy.firstName} ${event.invitedBy.lastName}`;

    try {
      if (event.newAttendee.user) {
        await this.notifyExistingUser({ user: event.newAttendee.user, event: event.event, invitedBy });
      } else {
        await this.sendEmailForNotExistingAttendee({
          attendee: event.newAttendee,
          event: event.event,
          invitedBy,
        });
      }
    } catch (e) {
      this.logger.error('Fail to notify new attendee', { error: e });
    }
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
    attendee: EventAttendee;
    event: Event;
    invitedBy: string;
  }): Promise<void> {
    await this.mailService.sendMail({
      to: params.attendee.getEmail(),
      subject: SUBJECT,
      template: MailTemplate.ADDED_TO_EVENT_NEW_USER,
      context: {
        eventTitle: params.event.title,
        registerUrl: this.frontendRoutes.routes.user.register(),
        invitedBy: params.invitedBy,
      },
      footer: this.mailFooters.forGuest({
        attendeeId: params.attendee.id,
        invitedBy: [params.invitedBy],
        eventTitle: params.event.title,
      }),
    });
  }
}
