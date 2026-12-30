import type {
  AddedToEventEmailProps,
  AddedToEventNewUserEmailProps,
  AddedToWishlistAsCoOwnerEmailProps,
  BirthdayReminderEmailProps,
  ConfirmEmailChangeEmailProps,
  EmailChangedConfirmationEmailProps,
  EmailChangedSuccessEmailProps,
  EmailChangeNotificationEmailProps,
  EmailFooterContent,
  NewItemsReminderEmailProps,
  NewsEmailProps,
  ResetPasswordEmailProps,
  SecretSantaCancelEmailProps,
  SecretSantaDrawEmailProps,
  WelcomeUserEmailProps,
  WishlistReminderEmailProps,
} from '@wishlist/mail';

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

/** What each template needs. Queued as is: a renamed key would break the emails still waiting when a version goes live. */
type MailContexts = {
  [MailTemplate.VERIFY_EMAIL]: { verificationCode: string; url: string };
  [MailTemplate.WELCOME_USER]: WelcomeUserEmailProps;
  [MailTemplate.SECRET_SANTA_DRAW]: SecretSantaDrawEmailProps;
  [MailTemplate.SECRET_SANTA_CANCEL]: SecretSantaCancelEmailProps;
  [MailTemplate.RESET_PASSWORD]: ResetPasswordEmailProps;
  [MailTemplate.NEW_ITEMS_REMINDER]: NewItemsReminderEmailProps;
  [MailTemplate.ADDED_TO_EVENT]: AddedToEventEmailProps;
  [MailTemplate.ADDED_TO_WISHLIST_AS_CO_OWNER]: AddedToWishlistAsCoOwnerEmailProps;
  [MailTemplate.ADDED_TO_EVENT_NEW_USER]: AddedToEventNewUserEmailProps;
  [MailTemplate.CONFIRM_EMAIL_CHANGE]: ConfirmEmailChangeEmailProps;
  [MailTemplate.EMAIL_CHANGE_NOTIFICATION]: EmailChangeNotificationEmailProps;
  [MailTemplate.EMAIL_CHANGED_CONFIRMATION]: EmailChangedConfirmationEmailProps;
  [MailTemplate.EMAIL_CHANGED_SUCCESS]: EmailChangedSuccessEmailProps;
  [MailTemplate.BIRTHDAY_REMINDER]: BirthdayReminderEmailProps;
  [MailTemplate.WISHLIST_REMINDER]: WishlistReminderEmailProps;
  [MailTemplate.NEWS]: NewsEmailProps;
};

type BaseMailPayload = {
  to: string | string[];
  subject: string;
  /** Left out of the emails about the account itself: nobody can turn them off. */
  footer?: EmailFooterContent;
  idempotencyKey?: string;
};

export type MailPayload = {
  [Template in MailTemplate]: BaseMailPayload & { template: Template; context: MailContexts[Template] };
}[MailTemplate];

/** Useless the next day: their link or their code has stopped working. */
const SHORT_LIVED_TEMPLATES: MailTemplate[] = [
  MailTemplate.VERIFY_EMAIL,
  MailTemplate.RESET_PASSWORD,
  MailTemplate.CONFIRM_EMAIL_CHANGE,
];

export const canWaitForTomorrow = (template: MailTemplate): boolean => !SHORT_LIVED_TEMPLATES.includes(template);

/** The provider takes no more emails until its quota starts again. */
export class MailQuotaExceededError extends Error {}

export interface MailProvider {
  /** Throws a `MailQuotaExceededError` when trying again soon is useless. */
  send(options: MailPayload): Promise<void>;
}
