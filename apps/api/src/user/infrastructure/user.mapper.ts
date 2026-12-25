import type { User } from '../domain/model/user.model';
import type { UserAccount } from '../domain/model/user-account.model';
import type { UserSession } from '../domain/model/user-session.model';

import { DateTime } from 'luxon';
import { match } from 'ts-pattern';

import {
  type CurrentUser as GqlCurrentUser,
  SignupSource as GqlSignupSource,
  type User as GqlUser,
  type UserAccount as GqlUserAccount,
  UserAccountProvider as GqlUserAccountProvider,
  UserAuthorities as GqlUserAuthorities,
  type UserFull as GqlUserFull,
  type UserSession as GqlUserSession,
  type UserSessionDevice as GqlUserSessionDevice,
  UserSessionDeviceType as GqlUserSessionDeviceType,
} from '../../gql/generated-types';
import { Authorities } from '../domain/authorities.enum';
import { SignupSource } from '../domain/signup-source.enum';
import { UserAccountProvider } from '../domain/user-account-provider.enum';
import { UserSessionDeviceType } from '../domain/user-session-device-type.enum';
import { type ParsedSessionDevice } from './user-agent.parser';

function toGqlSignupSource(source: SignupSource): GqlSignupSource {
  return match(source)
    .with(SignupSource.GOOGLE, () => GqlSignupSource.Google)
    .with(SignupSource.FRIENDS, () => GqlSignupSource.Friends)
    .with(SignupSource.SOCIAL, () => GqlSignupSource.Social)
    .with(SignupSource.OTHER, () => GqlSignupSource.Other)
    .exhaustive();
}

/** What other users may see: keep it to the public fields (see the `User` type of user.graphql). */
function toGqlUser(user: User): GqlUser {
  return {
    __typename: 'User',
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    pictureUrl: user.pictureUrl,
  };
}

/** The logged-in user with their private data: only for that user. */
function toGqlCurrentUser(user: User): GqlCurrentUser {
  return {
    __typename: 'CurrentUser',
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    isEmailVerified: user.isEmailVerified(),
    pictureUrl: user.pictureUrl,
    birthday: user.birthday ? DateTime.fromJSDate(user.birthday).toISODate() || '' : undefined,
    signupSource: user.signupSource ? toGqlSignupSource(user.signupSource) : undefined,
    signupSourceDetail: user.signupSourceDetail,
    isEnabled: user.isEnabled,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

function toGqlUserFull(user: User): GqlUserFull {
  const authorities: GqlUserAuthorities[] = user.authorities.map(authority => {
    const gqlAuthority = match(authority)
      .with(Authorities.ROLE_USER, () => GqlUserAuthorities.RoleUser)
      .with(Authorities.ROLE_ADMIN, () => GqlUserAuthorities.RoleAdmin)
      .with(Authorities.ROLE_SUPERADMIN, () => GqlUserAuthorities.RoleSuperadmin)
      .exhaustive();

    return gqlAuthority;
  });

  return {
    ...toGqlCurrentUser(user),
    __typename: 'UserFull',
    emailVerifiedAt: user.emailVerifiedAt?.toISOString(),
    authorities,
  };
}

function toGqlUserAccount(account: UserAccount): GqlUserAccount {
  const provider = match(account.provider)
    .with(UserAccountProvider.PASSWORD, () => GqlUserAccountProvider.Password)
    .with(UserAccountProvider.GOOGLE, () => GqlUserAccountProvider.Google)
    .with(UserAccountProvider.FACEBOOK, () => GqlUserAccountProvider.Facebook)
    .exhaustive();

  return {
    __typename: 'UserAccount',
    id: account.id,
    email: account.email,
    provider,
    pictureUrl: account.pictureUrl,
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
  };
}

/** A device read from a user agent: the browser of a session or of a push subscription. */
function toGqlUserSessionDevice(device: ParsedSessionDevice): GqlUserSessionDevice {
  const type = match(device.type)
    .with(UserSessionDeviceType.MOBILE, () => GqlUserSessionDeviceType.Mobile)
    .with(UserSessionDeviceType.TABLET, () => GqlUserSessionDeviceType.Tablet)
    .with(UserSessionDeviceType.DESKTOP, () => GqlUserSessionDeviceType.Desktop)
    .with(UserSessionDeviceType.UNKNOWN, () => GqlUserSessionDeviceType.Unknown)
    .exhaustive();

  return {
    __typename: 'UserSessionDevice',
    browser: device.browser,
    browserVersion: device.browserVersion,
    os: device.os,
    osVersion: device.osVersion,
    type,
    vendor: device.vendor,
    model: device.model,
    label: device.label,
  };
}

function toGqlUserSession(session: UserSession): GqlUserSession {
  return {
    __typename: 'UserSession',
    id: session.id,
    ip: session.ip,
    device: toGqlUserSessionDevice({
      browser: session.browser,
      browserVersion: session.browserVersion,
      os: session.os,
      osVersion: session.osVersion,
      type: session.deviceType,
      vendor: session.vendor,
      model: session.model,
      label: session.label,
    }),
    createdAt: session.createdAt.toISOString(),
    lastUsedAt: session.lastUsedAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
  };
}

export const userMapper = {
  toGqlUser,
  toGqlCurrentUser,
  toGqlUserFull,
  toGqlUserAccount,
  toGqlUserSession,
  toGqlUserSessionDevice,
};
