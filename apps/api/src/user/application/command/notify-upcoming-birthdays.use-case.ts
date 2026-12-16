import type { User } from '../../domain/model/user.model';
import type { UserRepository } from '../../domain/repository/user.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';
import { DateTime } from 'luxon';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { Notifier } from '../../../notification/application/notifier';
import { NotificationType } from '../../../notification/domain/notification-type.enum';

const BIRTHDAY_REMINDER_LEAD_DAYS = 30;

export function resolveBirthdayReminderTarget(now: DateTime): {
  month: number;
  day: number;
  includeLeapDay: boolean;
} {
  const target = now.plus({ days: BIRTHDAY_REMINDER_LEAD_DAYS });
  const includeLeapDay = !target.isInLeapYear && target.month === 2 && target.day === 28;

  return { month: target.month, day: target.day, includeLeapDay };
}

@Injectable()
export class NotifyUpcomingBirthdaysUseCase {
  private readonly logger = getLogger(NotifyUpcomingBirthdaysUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly notifier: Notifier,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  async execute(now: DateTime = DateTime.now()): Promise<void> {
    const target = resolveBirthdayReminderTarget(now);

    this.logger.info('Fetching users to remind of an upcoming birthday', target);

    const users = await this.userRepository.findEnabledWithBirthdayOn(target);

    if (users.length === 0) {
      this.logger.info('No birthday reminders to send');
      return;
    }

    this.logger.info(`Sending birthday reminder to ${users.length} user(s)`);

    for (const user of users) {
      await this.notify(user);
    }
  }

  private async notify(user: User): Promise<void> {
    try {
      const createEventUrl = this.frontendRoutes.routes.event.create();
      await this.notifier.notify({
        type: NotificationType.BIRTHDAY_REMINDER,
        recipient: { email: user.email, userId: user.id },
        mail: {
          subject: 'Votre anniversaire est dans 30 jours',
          template: MailTemplate.BIRTHDAY_REMINDER,
          context: {
            firstName: user.firstName,
            createEventUrl,
            createWishlistUrl: this.frontendRoutes.routes.wishlist.create(),
          },
        },
        push: {
          title: `🎂 Votre anniversaire approche, ${user.firstName} !`,
          body: 'Plus que 30 jours : créez votre événement et votre liste pour que vos proches puissent s’organiser.',
          url: createEventUrl,
          tag: 'birthday-reminder',
        },
      });
    } catch (error) {
      this.logger.error(`Fail to send birthday reminder to user ${user.id}`, { error: error });
    }
  }
}
