import type { ReactElement } from 'react';
// biome-ignore lint/correctness/noUnusedImports: react-dom/server is loaded at runtime by react-email's render, but it is only a peer dependency. Nx resolves it from this import to add it to the generated build package.json
import type * as ReactDOM from 'react-dom';

import {
  AddedToEventEmail,
  AddedToEventNewUserEmail,
  AddedToWishlistAsCoOwnerEmail,
  BirthdayReminderEmail,
  ConfirmEmailChangeEmail,
  EmailChangedConfirmationEmail,
  EmailChangedSuccessEmail,
  EmailChangeNotificationEmail,
  EmailFooterProvider,
  NewItemsReminderEmail,
  NewsEmail,
  ResetPasswordEmail,
  SecretSantaCancelEmail,
  SecretSantaDrawEmail,
  VerifyEmailEmail,
  WelcomeUserEmail,
  WishlistReminderEmail,
} from '@wishlist/mail';
import { match } from 'ts-pattern';

import { type MailPayload, MailTemplate } from './mail.type';

/** The whole email: the component of its template, and the foot that depends on who receives it. */
export const mapPayloadToEmail = (payload: MailPayload): ReactElement => (
  <EmailFooterProvider content={payload.footer}>{mapPayloadToTemplate(payload)}</EmailFooterProvider>
);

/**
 * Maps a queued mail payload to its react-email component, narrowing the
 * `context` to the right shape per template thanks to the discriminated union.
 */
const mapPayloadToTemplate = (payload: MailPayload): ReactElement =>
  match(payload)
    .with({ template: MailTemplate.VERIFY_EMAIL }, ({ context }) => (
      <VerifyEmailEmail code={context.verificationCode} url={context.url} />
    ))
    .with({ template: MailTemplate.WELCOME_USER }, ({ context }) => <WelcomeUserEmail {...context} />)
    .with({ template: MailTemplate.RESET_PASSWORD }, ({ context }) => <ResetPasswordEmail {...context} />)
    .with({ template: MailTemplate.SECRET_SANTA_DRAW }, ({ context }) => <SecretSantaDrawEmail {...context} />)
    .with({ template: MailTemplate.SECRET_SANTA_CANCEL }, ({ context }) => <SecretSantaCancelEmail {...context} />)
    .with({ template: MailTemplate.NEW_ITEMS_REMINDER }, ({ context }) => <NewItemsReminderEmail {...context} />)
    .with({ template: MailTemplate.ADDED_TO_EVENT }, ({ context }) => <AddedToEventEmail {...context} />)
    .with({ template: MailTemplate.ADDED_TO_EVENT_NEW_USER }, ({ context }) => (
      <AddedToEventNewUserEmail {...context} />
    ))
    .with({ template: MailTemplate.ADDED_TO_WISHLIST_AS_CO_OWNER }, ({ context }) => (
      <AddedToWishlistAsCoOwnerEmail {...context} />
    ))
    .with({ template: MailTemplate.CONFIRM_EMAIL_CHANGE }, ({ context }) => <ConfirmEmailChangeEmail {...context} />)
    .with({ template: MailTemplate.EMAIL_CHANGE_NOTIFICATION }, ({ context }) => (
      <EmailChangeNotificationEmail {...context} />
    ))
    .with({ template: MailTemplate.EMAIL_CHANGED_CONFIRMATION }, ({ context }) => (
      <EmailChangedConfirmationEmail {...context} />
    ))
    .with({ template: MailTemplate.EMAIL_CHANGED_SUCCESS }, ({ context }) => <EmailChangedSuccessEmail {...context} />)
    .with({ template: MailTemplate.BIRTHDAY_REMINDER }, ({ context }) => <BirthdayReminderEmail {...context} />)
    .with({ template: MailTemplate.WISHLIST_REMINDER }, ({ context }) => <WishlistReminderEmail {...context} />)
    .with({ template: MailTemplate.NEWS }, ({ context }) => <NewsEmail {...context} />)
    .exhaustive();
