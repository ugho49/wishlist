import { OnEvent } from '@znight/events';

import { MailLostEvent } from '../../../core/mail/mail-lost.event';
import { AdminAlerts } from '../admin-alerts';

export class MailLostHandler {
  constructor(private readonly adminAlerts: AdminAlerts) {}

  @OnEvent({ detached: true })
  async handle(_event: MailLostEvent) {
    await this.adminAlerts.send({
      subject: 'mail-lost',
      title: "Un email n'est pas parti",
      body: "Resend l'a refusé et il ne sera pas renvoyé. Le nombre d'emails perdus est dans l'administration.",
    });
  }
}
