import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';
import { chunk as createChunks } from 'lodash';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { attendeeRecipient, Notifier } from '../../../notification/application/notifier';
import { NotificationType } from '../../../notification/domain/notification-type.enum';
import { SecretSantaStartedEvent } from '../../domain/event/secret-santa-started.event';

export class SecretSantaStartedHandler {
  private readonly logger = getLogger(SecretSantaStartedHandler.name);

  constructor(
    private readonly notifier: Notifier,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(params: SecretSantaStartedEvent) {
    this.logger.info('Secret santa started event received', { eventId: params.eventId });
    const { eventTitle, eventId, organizers, drawns, isStandalone, budget, description } = params;
    const { routes } = this.frontendRoutes;
    const eventUrl = isStandalone ? routes.secretSanta.byEventId(eventId) : routes.event.byId(eventId);
    const eurosFormatter = Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    });
    const budgetFormatted = budget ? eurosFormatter.format(budget) : undefined;

    const chunks = createChunks(drawns, 10);

    this.logger.info('Notifying attendees...', { eventTitle, eventId, count: drawns.length });
    for (const chunk of chunks) {
      await Promise.all(
        chunk.map(({ attendeeId, email, userId, revealToken }) =>
          this.notifier.notify({
            type: NotificationType.SECRET_SANTA,
            recipient: attendeeRecipient({ attendeeId, email, userId }, { title: eventTitle, organizers }),
            mail: {
              subject: 'Votre tirage Secret Santa vous attend',
              template: MailTemplate.SECRET_SANTA_DRAW,
              context: {
                eventTitle,
                // Without an account, a personal link shows the draw
                eventUrl: !userId && revealToken ? routes.secretSanta.draw(revealToken) : eventUrl,
                isStandalone,
                budget: budgetFormatted,
                description: description || undefined,
              },
            },
            push: {
              title: '🎅 Le tirage Secret Santa est fait !',
              body: `Découvrez à qui vous offrez un cadeau pour « ${eventTitle} »${budget ? ` (budget ${budgetFormatted})` : ''}.`,
              url: eventUrl,
              tag: `secret-santa-${eventId}`,
            },
          }),
        ),
      );
    }
    this.logger.info('Attendees notified', { eventTitle, eventId, count: drawns.length });
  }
}
