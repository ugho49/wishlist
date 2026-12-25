import type { SQL } from 'bun';
import type { SignedAs } from './use-test-app';

import { uuid } from '@wishlist/common';
import { DateTime } from 'luxon';

import { PasswordManager } from '../src/core/common/password-manager';
import { hashToken } from '../src/core/common/random-token';
import { AttendeeRole } from '../src/event/domain/attendee-role.enum';
import { type NotificationChannel } from '../src/notification/domain/notification-channel.enum';
import { type NotificationType } from '../src/notification/domain/notification-type.enum';
import { type SecretSantaStatus } from '../src/secret-santa/domain/secret-santa-status.enum';
import { Authorities } from '../src/user/domain/authorities.enum';
import { parseUserAgent } from '../src/user/domain/user-agent.parser';
import { WishlistMode } from '../src/wishlist/domain/wishlist-mode.enum';

function toSqlArray(values: readonly string[]): string {
  return `{${values.map(value => `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`).join(',')}}`;
}

export class Fixtures {
  static readonly USER_TABLE = '"user"';
  static readonly USER_ACCOUNT_TABLE = 'user_account';
  static readonly USER_SESSION_TABLE = 'user_session';
  static readonly USER_NOTIFICATION_PREFERENCE_TABLE = 'user_notification_preference';
  static readonly PUSH_SUBSCRIPTION_TABLE = 'push_subscription';
  static readonly USER_EMAIL_VERIFICATION_TABLE = 'user_email_verification';
  static readonly USER_PASSWORD_VERIFICATION_TABLE = 'user_password_verification';
  static readonly USER_EMAIL_CHANGE_VERIFICATION_TABLE = 'user_email_change_verification';
  static readonly NEWS_RECEIPT_TABLE = 'news_receipt';
  static readonly NEWS_SENDING_TABLE = 'news_sending';
  static readonly EVENT_TABLE = 'event';
  static readonly EVENT_ATTENDEE_TABLE = 'event_attendee';
  static readonly EVENT_WISHLIST_TABLE = 'event_wishlist';
  static readonly WISHLIST_TABLE = 'wishlist';
  static readonly ITEM_TABLE = 'item';
  static readonly ITEM_TAKER_TABLE = 'item_taker';
  static readonly SECRET_SANTA_TABLE = 'secret_santa';
  static readonly SECRET_SANTA_USER_TABLE = 'secret_santa_user';
  static readonly DEFAULT_USER_PASSWORD = 'Password123';
  static readonly BASE_USER_EMAIL = 'test@test.fr';
  static readonly ADMIN_USER_EMAIL = 'admin@admin.fr';
  static readonly SUPERADMIN_USER_EMAIL = 'superadmin@admin.fr';

  constructor(private readonly sql: SQL) {}

  async getSignedUserId(signedAs: SignedAs): Promise<string> {
    let email: string;

    switch (signedAs) {
      case 'BASE_USER':
        email = Fixtures.BASE_USER_EMAIL;
        break;
      case 'ADMIN_USER':
        email = Fixtures.ADMIN_USER_EMAIL;
        break;
      case 'SUPERADMIN_USER':
        email = Fixtures.SUPERADMIN_USER_EMAIL;
        break;
      default:
        throw new Error(`Unknown signedAs value: ${signedAs}`);
    }

    const result = await this.sql.unsafe(`SELECT id FROM ${Fixtures.USER_TABLE} WHERE email = $1`, [email]);

    if (result.length > 1) {
      throw new Error(`Multiple users found for email: ${email}`);
    }

    if (result.length === 0) {
      throw new Error(`No user found for email: ${email}`);
    }

    return result[0]!.id;
  }

  async insertUser(parameters: {
    email: string;
    firstname: string;
    lastname: string;
    password?: string;
    authorities?: Authorities[];
    /** True unless told otherwise: as for most users, long after their sign-up. */
    isEmailVerified?: boolean;
  }): Promise<string> {
    const id = uuid();
    const { email, firstname, lastname, password, authorities, isEmailVerified = true } = parameters;
    const passwordHash = await PasswordManager.hash(password ?? Fixtures.DEFAULT_USER_PASSWORD);

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.USER_TABLE} (id, email, first_name, last_name, authorities, email_verified_at) VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        email,
        firstname,
        lastname,
        toSqlArray(authorities ?? [Authorities.ROLE_USER]),
        isEmailVerified ? new Date() : null,
      ],
    );

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.USER_ACCOUNT_TABLE} (id, user_id, provider, email, password_hash) VALUES ($1, $2, $3, $4, $5)`,
      [uuid(), id, 'password', email, passwordHash],
    );

    return id;
  }

  async insertUserAndAddItToEventAsAttendee(
    parameters: Parameters<typeof this.insertUser>[0] & { eventId: string },
  ): Promise<{ userId: string; attendeeId: string }> {
    const userId = await this.insertUser(parameters);
    const attendeeId = await this.insertActiveAttendee({ eventId: parameters.eventId, userId });
    return { userId, attendeeId };
  }

  async insertUserSession(parameters: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    revokedAt?: Date | null;
    ip?: string;
    userAgent?: string;
  }): Promise<string> {
    const id = uuid();
    const { userId, tokenHash, expiresAt, revokedAt, ip, userAgent } = parameters;
    const device = parseUserAgent(userAgent);

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.USER_SESSION_TABLE} (id, user_id, token_hash, user_agent, browser, browser_version, os, os_version, device_type, vendor, model, label, ip, expires_at, revoked_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        id,
        userId,
        tokenHash,
        userAgent ?? null,
        device.browser,
        device.browserVersion ?? null,
        device.os,
        device.osVersion ?? null,
        device.type,
        device.vendor ?? null,
        device.model ?? null,
        device.label,
        ip ?? null,
        expiresAt.toISOString(),
        revokedAt?.toISOString() ?? null,
      ],
    );

    return id;
  }

  insertAdminUser(): Promise<string> {
    return this.insertUser({
      email: Fixtures.ADMIN_USER_EMAIL,
      firstname: 'Admin',
      lastname: 'ADMIN',
      authorities: [Authorities.ROLE_ADMIN],
    });
  }

  insertSuperAdminUser(): Promise<string> {
    return this.insertUser({
      email: Fixtures.SUPERADMIN_USER_EMAIL,
      firstname: 'Super',
      lastname: 'Admin',
      authorities: [Authorities.ROLE_SUPERADMIN],
    });
  }

  insertBaseUser(): Promise<string> {
    return this.insertUser({
      email: Fixtures.BASE_USER_EMAIL,
      firstname: 'John',
      lastname: 'Doe',
      authorities: [Authorities.ROLE_USER],
    });
  }

  async insertNotificationPreference(parameters: {
    userId: string;
    type: NotificationType;
    channel: NotificationChannel;
  }): Promise<void> {
    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE} (user_id, type, channel) VALUES ($1, $2, $3)`,
      [parameters.userId, parameters.type, parameters.channel],
    );
  }

  async insertPushSubscription(parameters: {
    userId: string;
    endpoint: string;
    p256dh?: string;
    auth?: string;
    userAgent?: string;
    updatedAt?: Date;
  }): Promise<string> {
    const id = uuid();
    const { userId, endpoint, p256dh, auth, userAgent, updatedAt } = parameters;
    const device = parseUserAgent(userAgent);

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.PUSH_SUBSCRIPTION_TABLE} (id, user_id, endpoint, p256dh, auth, user_agent, browser, browser_version, os, os_version, device_type, vendor, model, label, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        id,
        userId,
        endpoint,
        p256dh ?? 'p256dh-key',
        auth ?? 'auth-key',
        userAgent ?? null,
        device.browser,
        device.browserVersion ?? null,
        device.os,
        device.osVersion ?? null,
        device.type,
        device.vendor ?? null,
        device.model ?? null,
        device.label,
        (updatedAt ?? new Date()).toISOString(),
      ],
    );

    return id;
  }

  async insertEvent(parameters: {
    title: string;
    description?: string;
    icon?: string;
    eventDate: Date;
  }): Promise<string> {
    const id = uuid();
    const { title, description, icon, eventDate } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.EVENT_TABLE} (id, title, description, icon, event_date) VALUES ($1, $2, $3, $4, $5)`,
      [id, title, description, icon, eventDate.toISOString().split('T')[0] as string],
    );

    return id;
  }

  async insertEventWithCreator(parameters: {
    title: string;
    description?: string;
    icon?: string;
    eventDate?: Date;
    creatorId: string;
  }): Promise<{ eventId: string; attendeeId: string; eventDate: DateTime }> {
    const eventDate = parameters.eventDate ?? DateTime.now().plus({ days: 30 }).toJSDate();
    const eventId = await this.insertEvent({ ...parameters, eventDate });
    const attendeeId = await this.insertCreatorAttendee({ eventId, userId: parameters.creatorId });
    return { eventId, attendeeId, eventDate: DateTime.fromJSDate(eventDate) };
  }

  async insertEventWithMaintainer(parameters: {
    title: string;
    description?: string;
    icon?: string;
    eventDate?: Date;
    maintainerId: string;
  }): Promise<{ eventId: string; attendeeId: string; eventDate: DateTime }> {
    return await this.insertEventWithCreator({ ...parameters, creatorId: parameters.maintainerId });
  }

  async insertWishlist(parameters: {
    eventIds: string[];
    userId: string;
    title: string;
    description?: string;
    mode?: WishlistMode;
    coOwnerId?: string;
    logoUrl?: string;
    /** Makes the list public, behind this token. */
    publicToken?: string;
  }): Promise<string> {
    const id = uuid();
    const { eventIds, title, description, userId, mode, coOwnerId, logoUrl, publicToken } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.WISHLIST_TABLE} (id, title, description, owner_id, mode, co_owner_id, logo_url, is_public, public_token) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        title,
        description,
        userId,
        mode ?? WishlistMode.SURPRISE,
        coOwnerId ?? null,
        logoUrl ?? null,
        publicToken !== undefined,
        publicToken ?? null,
      ],
    );

    for (const eventId of eventIds) {
      await this.sql.unsafe(`INSERT INTO ${Fixtures.EVENT_WISHLIST_TABLE} (event_id, wishlist_id) VALUES ($1, $2)`, [
        eventId,
        id,
      ]);
    }

    return id;
  }

  async insertPendingAttendee(parameters: {
    eventId: string;
    tempUserEmail: string;
    role?: AttendeeRole;
  }): Promise<string> {
    const id = uuid();
    const { eventId, tempUserEmail, role } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.EVENT_ATTENDEE_TABLE} (id, event_id, temp_user_email, role) VALUES ($1, $2, $3, $4)`,
      [id, eventId, tempUserEmail, role ?? AttendeeRole.PARTICIPANT],
    );

    return id;
  }

  async insertActiveAttendee(parameters: { eventId: string; userId: string; role?: AttendeeRole }): Promise<string> {
    const id = uuid();
    const { eventId, userId, role } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.EVENT_ATTENDEE_TABLE} (id, event_id, user_id, role) VALUES ($1, $2, $3, $4)`,
      [id, eventId, userId, role ?? AttendeeRole.PARTICIPANT],
    );

    return id;
  }

  insertCreatorAttendee(parameters: { eventId: string; userId: string }): Promise<string> {
    return this.insertActiveAttendee({
      eventId: parameters.eventId,
      userId: parameters.userId,
      role: AttendeeRole.CREATOR,
    });
  }

  insertAdminAttendee(parameters: { eventId: string; userId: string }): Promise<string> {
    return this.insertActiveAttendee({
      eventId: parameters.eventId,
      userId: parameters.userId,
      role: AttendeeRole.ADMIN,
    });
  }

  insertMaintainerAttendee(parameters: { eventId: string; userId: string }): Promise<string> {
    return this.insertCreatorAttendee(parameters);
  }

  /** Replaces the code that the user received, whose value is only in the email. */
  async setEmailVerificationCode(parameters: { userId: string; code: string; expiredAt?: Date }): Promise<void> {
    const { userId, code, expiredAt } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.USER_EMAIL_VERIFICATION_TABLE} (user_id, code_hash, expired_at) VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE SET code_hash = excluded.code_hash, expired_at = excluded.expired_at`,
      [userId, await PasswordManager.hash(code), expiredAt ?? new Date(Date.now() + 60_000)],
    );
  }

  async insertUserPasswordVerification(parameters: {
    userId: string;
    token: string;
    expiredAt: Date;
  }): Promise<string> {
    const { userId, token, expiredAt } = parameters;
    const id = uuid();

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.USER_PASSWORD_VERIFICATION_TABLE} (id, user_id, token, expired_at) VALUES ($1, $2, $3, $4)`,
      [id, userId, hashToken(token), expiredAt],
    );

    return id;
  }

  async insertUserEmailChangeVerification(parameters: {
    userId: string;
    newEmail: string;
    token: string;
    refusalToken?: string;
    requestedBySessionId?: string;
    expiredAt: Date;
  }): Promise<string> {
    const { userId, newEmail, token, refusalToken, requestedBySessionId, expiredAt } = parameters;
    const id = uuid();

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.USER_EMAIL_CHANGE_VERIFICATION_TABLE} (id, user_id, new_email, token, refusal_token_hash, requested_by_session_id, expired_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        userId,
        newEmail,
        hashToken(token),
        refusalToken ? hashToken(refusalToken) : null,
        requestedBySessionId ?? null,
        expiredAt,
      ],
    );

    return id;
  }

  /** The secret of the personal link of a participant without an account, once the draw is done. */
  async getRevealToken(pendingEmail: string): Promise<string> {
    const [row] = await this.sql.unsafe(
      `SELECT u.reveal_token FROM ${Fixtures.SECRET_SANTA_USER_TABLE} u JOIN ${Fixtures.EVENT_ATTENDEE_TABLE} a ON a.id = u.attendee_id WHERE a.temp_user_email = $1`,
      [pendingEmail],
    );
    return row!.reveal_token;
  }

  async insertSecretSanta(parameters: {
    eventId: string;
    description?: string;
    budget?: number;
    status: SecretSantaStatus;
  }): Promise<string> {
    const id = uuid();
    const { eventId, description, budget, status } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.SECRET_SANTA_TABLE} (id, event_id, description, budget, status) VALUES ($1, $2, $3, $4, $5)`,
      [id, eventId, description ?? null, budget, status],
    );

    return id;
  }

  async insertSecretSantaUser(parameters: {
    secretSantaId: string;
    attendeeId: string;
    drawUserId?: string;
    exclusions?: string[];
    drawRevealedAt?: Date;
  }): Promise<string> {
    const id = uuid();
    const { secretSantaId, attendeeId, drawUserId, exclusions, drawRevealedAt } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.SECRET_SANTA_USER_TABLE} (id, secret_santa_id, attendee_id, draw_user_id, exclusions, draw_revealed_at) VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, secretSantaId, attendeeId, drawUserId, toSqlArray(exclusions ?? []), drawRevealedAt ?? null],
    );

    return id;
  }

  async insertItem(parameters: {
    wishlistId: string;
    name: string;
    description?: string;
    url?: string;
    isSuggested?: boolean;
    score?: number;
    takerId?: string;
    takenAt?: Date;
    pictureUrl?: string;
  }): Promise<string> {
    const id = uuid();
    const { wishlistId, name, description, url, isSuggested, score, takerId, takenAt, pictureUrl } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.ITEM_TABLE} (id, wishlist_id, name, description, url, is_suggested, score, picture_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, wishlistId, name, description, url, isSuggested ?? false, score, pictureUrl],
    );

    if (takerId) {
      await this.insertItemTaker({ itemId: id, userId: takerId, takenAt });
    }

    return id;
  }

  async insertItemTaker(parameters: {
    itemId: string;
    userId: string;
    takenAt?: Date;
    purchasedAt?: Date;
  }): Promise<void> {
    const { itemId, userId, takenAt, purchasedAt } = parameters;

    await this.sql.unsafe(
      `INSERT INTO ${Fixtures.ITEM_TAKER_TABLE} (item_id, user_id, taken_at, purchased_at) VALUES ($1, $2, $3, $4)`,
      [itemId, userId, takenAt ?? new Date(), purchasedAt ?? null],
    );
  }
}
