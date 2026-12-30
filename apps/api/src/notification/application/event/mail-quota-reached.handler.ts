import { OnEvent } from '@znight/events';

import { MailQuotaReachedEvent } from '../../../core/mail/mail-quota-reached.event';
import { AdminAlerts } from '../admin-alerts';

export class MailQuotaReachedHandler {
  constructor(private readonly adminAlerts: AdminAlerts) {}

  @OnEvent({ detached: true })
  async handle(_event: MailQuotaReachedEvent) {
    await this.adminAlerts.send({
      subject: 'mail-quota',
      title: "Plus d'emails pour aujourd'hui",
      body: 'Le quota de Resend est atteint. Les emails refusés repartiront dans les prochains jours, sauf les codes et les liens de mot de passe.',
    });
  }
}
