import type { EmailFooterContent } from '@wishlist/mail';

/**
 * The sender email address.
 * Each new domain addition must be validated by the email provider.
 */
export enum MailSender {
  CONTACT = 'Wishlist App <contact@wishlistapp.fr>',
}

export enum MailTemplate {
  VERIFY_EMAIL = 'verify-email',
  WELCOME_USER = 'welcome-user',
  SECRET_SANTA_DRAW = 'secret-santa-draw',
  SECRET_SANTA_CANCEL = 'secret-santa-cancel',
  RESET_PASSWORD = 'reset-password',
  NEW_ITEMS_REMINDER = 'new-items-reminder',
  ADDED_TO_EVENT = 'added-to-event',
  ADDED_TO_WISHLIST_AS_CO_OWNER = 'added-to-wishlist-as-co-owner',
  ADDED_TO_EVENT_NEW_USER = 'added-to-event-new-user',
  CONFIRM_EMAIL_CHANGE = 'confirm-email-change',
  EMAIL_CHANGE_NOTIFICATION = 'email-change-notification',
  EMAIL_CHANGED_CONFIRMATION = 'email-changed-confirmation',
  EMAIL_CHANGED_SUCCESS = 'email-changed-success',
  BIRTHDAY_REMINDER = 'birthday-reminder',
  WISHLIST_REMINDER = 'wishlist-reminder',
  NEWS = 'news',
}

export type VerifyEmailContext = {
  verificationCode: string;
  url: string;
};

export type WelcomeUserContext = {
  mainUrl: string;
};

export type SecretSantaDrawContext = {
  eventTitle: string;
  eventUrl: string;
  budget?: string;
  description?: string;
  isStandalone: boolean;
};

export type SecretSantaCancelContext = {
  eventTitle: string;
  eventUrl: string;
};

export type ResetPasswordContext = {
  url: string;
};

export type NewItemsReminderContext = {
  updates: Array<{
    ownerName: string;
    wishlistTitle: string;
    wishlistUrl: string;
    nbItems: number;
    eventTitles: string[];
  }>;
};

export type AddedToEventContext = {
  eventTitle: string;
  eventUrl: string;
  invitedBy: string;
};

export type AddedToWishlistAsCoOwnerContext = {
  wishlistTitle: string;
  wishlistUrl: string;
  invitedBy: string;
};

export type AddedToEventNewUserContext = {
  eventTitle: string;
  registerUrl: string;
  invitedBy: string;
};

export type ConfirmEmailChangeContext = {
  url: string;
  newEmail: string;
};

export type EmailChangeNotificationContext = {
  newEmail: string;
  refuseUrl: string;
};

export type EmailChangedConfirmationContext = {
  newEmail: string;
};

export type EmailChangedSuccessContext = {
  email: string;
};

export type BirthdayReminderContext = {
  firstName: string;
  createEventUrl: string;
  createWishlistUrl: string;
};

export type WishlistReminderContext = {
  eventTitle: string;
  remindedBy: string;
  daysLeft: number;
  url: string;
  hasAccount: boolean;
};

export type NewsContext = {
  appUrl: string;
  publicListUrl: string;
  secretSantaUrl: string;
  /** Left out when the server sends no push. */
  notificationsUrl?: string;
  termsUrl: string;
  privacyUrl: string;
};

type BaseMailPayload = {
  to: string | string[];
  subject: string;
  /** Left out of the emails about the account itself: nobody can turn them off. */
  footer?: EmailFooterContent;
  idempotencyKey?: string;
};

export type MailPayload = BaseMailPayload &
  (
    | {
        template: MailTemplate.VERIFY_EMAIL;
        context: VerifyEmailContext;
      }
    | {
        template: MailTemplate.WELCOME_USER;
        context: WelcomeUserContext;
      }
    | {
        template: MailTemplate.SECRET_SANTA_DRAW;
        context: SecretSantaDrawContext;
      }
    | {
        template: MailTemplate.SECRET_SANTA_CANCEL;
        context: SecretSantaCancelContext;
      }
    | {
        template: MailTemplate.RESET_PASSWORD;
        context: ResetPasswordContext;
      }
    | {
        template: MailTemplate.NEW_ITEMS_REMINDER;
        context: NewItemsReminderContext;
      }
    | {
        template: MailTemplate.ADDED_TO_EVENT;
        context: AddedToEventContext;
      }
    | {
        template: MailTemplate.ADDED_TO_WISHLIST_AS_CO_OWNER;
        context: AddedToWishlistAsCoOwnerContext;
      }
    | {
        template: MailTemplate.ADDED_TO_EVENT_NEW_USER;
        context: AddedToEventNewUserContext;
      }
    | {
        template: MailTemplate.CONFIRM_EMAIL_CHANGE;
        context: ConfirmEmailChangeContext;
      }
    | {
        template: MailTemplate.EMAIL_CHANGE_NOTIFICATION;
        context: EmailChangeNotificationContext;
      }
    | {
        template: MailTemplate.EMAIL_CHANGED_CONFIRMATION;
        context: EmailChangedConfirmationContext;
      }
    | {
        template: MailTemplate.EMAIL_CHANGED_SUCCESS;
        context: EmailChangedSuccessContext;
      }
    | {
        template: MailTemplate.BIRTHDAY_REMINDER;
        context: BirthdayReminderContext;
      }
    | {
        template: MailTemplate.WISHLIST_REMINDER;
        context: WishlistReminderContext;
      }
    | {
        template: MailTemplate.NEWS;
        context: NewsContext;
      }
  );

export interface MailProvider {
  send(options: MailPayload): Promise<void>;
}
