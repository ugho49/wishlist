import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailService } from '../../../core/mail/mail.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';

export class UserEmailVerifiedHandler {
  private readonly logger = getLogger(UserEmailVerifiedHandler.name);

  constructor(
    private readonly mailService: MailService,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(params: UserEmailVerifiedEvent) {
    this.logger.info('User email verified event received, sending welcome email...', { userId: params.userId });

    await this.mailService.sendMail({
      to: params.email,
      subject: 'Bienvenue sur Wishlist !',
      template: MailTemplate.WELCOME_USER,
      // The code typed in two tabs at once makes one welcome
      idempotencyKey: `welcome/${params.userId}`,
      context: {
        mainUrl: this.frontendRoutes.routes.home(),
      },
    });
  }
}
