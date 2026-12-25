import type { AttendeeId, UserId } from '@wishlist/common';
import type { EmailFooterContent } from '@wishlist/mail';

import { Injectable } from '@znight/core';

import { LinkSigner } from '../../auth/infrastructure/link-signer';
import { FrontendRoutesService } from '../../core/frontend-routes/frontend-routes.service';
import { canBeDisabled } from '../domain/model/notification-preferences.model';
import { type NotificationType } from '../domain/notification-type.enum';

/** Someone without an account, whose address was entered by an organizer. */
export type Guest = {
  attendeeId: AttendeeId;
  /** Several names when any of them may have entered the address. */
  invitedBy: string[];
  eventTitle: string;
};

const oneOf = new Intl.ListFormat('fr', { type: 'disjunction' });

/** The foot of the emails that nobody asked for one by one: how to stop them, and for a guest, why they get them. */
@Injectable()
export class MailFooters {
  constructor(
    private readonly linkSigner: LinkSigner,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  forUser(userId: UserId, type: NotificationType): EmailFooterContent {
    const { routes } = this.frontendRoutes;
    const token = this.linkSigner.sign(`notification:${type}`, userId);

    return {
      audience: 'user',
      settingsUrl: routes.user.notificationSettings(),
      unsubscribeUrl: canBeDisabled(type) ? routes.stopEmails.notification({ type, token }) : undefined,
    };
  }

  forGuest({ attendeeId, invitedBy, eventTitle }: Guest): EmailFooterContent {
    const { routes } = this.frontendRoutes;

    return {
      audience: 'guest',
      invitedBy: invitedBy.length > 0 ? oneOf.format(invitedBy) : 'un organisateur',
      eventTitle,
      removeUrl: routes.stopEmails.guest(this.linkSigner.sign('guest', attendeeId)),
      privacyUrl: routes.privacy(),
    };
  }
}
