import { Config } from '@znight/config';

export const FIFTEEN_MINUTES_IN_SECONDS = 15 * 60;
export const ONE_HOUR_IN_SECONDS = 60 * 60;
export const ONE_DAY_IN_SECONDS = 24 * ONE_HOUR_IN_SECONDS;

/**
 * Limits of the operations that reveal who has an account, send emails to any address, create
 * accounts, check a password or read a web page.
 */
@Config('rateLimit')
export class RateLimitConfig {
  /** RATE_LIMIT_USER_BY_EMAIL_PER_USER: account lookups by exact email, per user and per hour */
  userByEmailPerUser = 30;
  /** RATE_LIMIT_USER_BY_EMAIL_PER_IP: account lookups by exact email, per client address and per hour */
  userByEmailPerIp = 60;
  /** RATE_LIMIT_INVITATIONS_PER_USER: event attendees invited or reminded to fill their wishlist and co-owners added, per user and per day */
  invitationsPerUser = 100;
  /** RATE_LIMIT_DRAW_EMAILS_PER_USER: emails of the draws made and of their possible cancellation, per user and per day */
  drawEmailsPerUser = 1000;
  /** RATE_LIMIT_DRAWS_PER_SECRET_SANTA: draws of one Secret Santa, per day */
  drawsPerSecretSanta = 5;
  /** RATE_LIMIT_LOGIN_PER_EMAIL: login attempts on one email, per 15 minutes */
  loginPerEmail = 10;
  /** RATE_LIMIT_LOGIN_PER_IP: login attempts, per client address and per 15 minutes */
  loginPerIp = 30;
  /** RATE_LIMIT_GOOGLE_LOGIN_PER_IP: logins with Google, per client address and per 15 minutes */
  googleLoginPerIp = 30;
  /** RATE_LIMIT_REFRESH_SESSION_PER_IP: sessions renewed, per client address (many people can share one) and per 15 minutes */
  refreshSessionPerIp = 600;
  /** RATE_LIMIT_IDENTITY_CHECK_PER_USER: identities checked for a signed-in user (new password or email, Google linked, account deleted), per 15 minutes */
  identityCheckPerUser = 10;
  /** RATE_LIMIT_EMAIL_LINK_PER_IP: links received by email that are used, per client address and per 15 minutes */
  emailLinkPerIp = 30;
  /** RATE_LIMIT_SIGN_UP_PER_IP: sign-up attempts and accounts created with Google, per client address and per hour */
  signUpPerIp = 10;
  /** RATE_LIMIT_RESET_PASSWORD_EMAIL_PER_EMAIL: reset password emails asked for one email, per hour */
  resetPasswordEmailPerEmail = 3;
  /** RATE_LIMIT_RESET_PASSWORD_EMAIL_PER_IP: reset password emails asked, per client address and per hour */
  resetPasswordEmailPerIp = 10;
  /** RATE_LIMIT_EMAIL_CODE_PER_USER: codes typed to confirm the address of a new account, per user and per day */
  emailCodePerUser = 20;
  /** RATE_LIMIT_EMAIL_CODE_SENT_PER_USER: codes sent again to the address of a new account, per user and per day */
  emailCodeSentPerUser = 5;
  /** RATE_LIMIT_SCAN_ITEM_URL_PER_USER: shop pages read to find the picture of an item, per user and per hour */
  scanItemUrlPerUser = 100;
  /** RATE_LIMIT_TEST_PUSH_PER_USER: test notifications sent, per user and per hour */
  testPushPerUser = 10;
}
