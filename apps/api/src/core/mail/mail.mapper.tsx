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
    .with({ template: MailTemplate.WELCOME_USER }, ({ context }) => <WelcomeUserEmail mainUrl={context.mainUrl} />)
    .with({ template: MailTemplate.RESET_PASSWORD }, ({ context }) => <ResetPasswordEmail url={context.url} />)
    .with({ template: MailTemplate.SECRET_SANTA_DRAW }, ({ context }) => (
      <SecretSantaDrawEmail
        budget={context.budget}
        description={context.description}
        eventTitle={context.eventTitle}
        eventUrl={context.eventUrl}
        isStandalone={context.isStandalone}
      />
    ))
    .with({ template: MailTemplate.SECRET_SANTA_CANCEL }, ({ context }) => (
      <SecretSantaCancelEmail eventTitle={context.eventTitle} eventUrl={context.eventUrl} />
    ))
    .with({ template: MailTemplate.NEW_ITEMS_REMINDER }, ({ context }) => (
      <NewItemsReminderEmail updates={context.updates} />
    ))
    .with({ template: MailTemplate.ADDED_TO_EVENT }, ({ context }) => (
      <AddedToEventEmail eventTitle={context.eventTitle} eventUrl={context.eventUrl} invitedBy={context.invitedBy} />
    ))
    .with({ template: MailTemplate.ADDED_TO_EVENT_NEW_USER }, ({ context }) => (
      <AddedToEventNewUserEmail
        eventTitle={context.eventTitle}
        invitedBy={context.invitedBy}
        registerUrl={context.registerUrl}
      />
    ))
    .with({ template: MailTemplate.ADDED_TO_WISHLIST_AS_CO_OWNER }, ({ context }) => (
      <AddedToWishlistAsCoOwnerEmail
        invitedBy={context.invitedBy}
        wishlistTitle={context.wishlistTitle}
        wishlistUrl={context.wishlistUrl}
      />
    ))
    .with({ template: MailTemplate.CONFIRM_EMAIL_CHANGE }, ({ context }) => (
      <ConfirmEmailChangeEmail newEmail={context.newEmail} url={context.url} />
    ))
    .with({ template: MailTemplate.EMAIL_CHANGE_NOTIFICATION }, ({ context }) => (
      <EmailChangeNotificationEmail newEmail={context.newEmail} refuseUrl={context.refuseUrl} />
    ))
    .with({ template: MailTemplate.EMAIL_CHANGED_CONFIRMATION }, ({ context }) => (
      <EmailChangedConfirmationEmail newEmail={context.newEmail} />
    ))
    .with({ template: MailTemplate.EMAIL_CHANGED_SUCCESS }, ({ context }) => (
      <EmailChangedSuccessEmail email={context.email} />
    ))
    .with({ template: MailTemplate.BIRTHDAY_REMINDER }, ({ context }) => (
      <BirthdayReminderEmail
        createEventUrl={context.createEventUrl}
        createWishlistUrl={context.createWishlistUrl}
        firstName={context.firstName}
      />
    ))
    .with({ template: MailTemplate.WISHLIST_REMINDER }, ({ context }) => (
      <WishlistReminderEmail
        daysLeft={context.daysLeft}
        eventTitle={context.eventTitle}
        hasAccount={context.hasAccount}
        remindedBy={context.remindedBy}
        url={context.url}
      />
    ))
    .with({ template: MailTemplate.NEWS }, ({ context }) => <NewsEmail {...context} />)
    .exhaustive();
