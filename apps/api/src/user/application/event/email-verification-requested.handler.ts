import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailService } from '../../../core/mail/mail.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { EmailVerificationRequestedEvent } from '../../domain/event/email-verification-requested.event';

export class EmailVerificationRequestedHandler {
  private readonly logger = getLogger(EmailVerificationRequestedHandler.name);

  constructor(
    private readonly mailService: MailService,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(params: EmailVerificationRequestedEvent) {
    this.logger.info('Email verification requested event received, sending the code...', { userId: params.userId });

    await this.mailService.sendMail({
      to: params.email,
      subject: 'Votre code de confirmation',
      template: MailTemplate.VERIFY_EMAIL,
      context: {
        verificationCode: params.verificationCode,
        url: this.frontendRoutes.routes.user.verifyEmail({ verificationCode: params.verificationCode }),
      },
    });
  }
}
