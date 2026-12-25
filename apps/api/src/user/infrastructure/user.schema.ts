import { INPUT_LIMITS, type UserAccountId, type UserId, type UserSessionId } from '@wishlist/common';
import { match } from 'ts-pattern';
import z from 'zod';

import {
  type ChangeUserPasswordInput,
  type ConfirmEmailChangeInput,
  type DeleteAccountInput,
  SignupSource as GqlSignupSource,
  type LinkUserToGoogleInput,
  type RefuseEmailChangeInput,
  type RegisterUserInput,
  type RequestEmailChangeInput,
  type ResetPasswordInput,
  type RevokeSessionInput,
  type SendResetPasswordEmailInput,
  type SetSignupSourceInput,
  type UpdateUserPictureFromAccountInput,
  type UpdateUserProfileInput,
  type VerifyEmailInput,
} from '../../gql/generated-types';
import { SignupSource } from '../domain/signup-source.enum';

export const UserIdSchema = z.string().transform(val => val as UserId);

export const UserSessionIdSchema = z.string().transform(val => val as UserSessionId);

export const PasswordSchema = z.string().min(INPUT_LIMITS.passwordMin).max(INPUT_LIMITS.passwordMax);

export const SearchUsersKeywordSchema = z.string().trim().min(2).max(100);

export const UserByEmailSchema = z.email().max(INPUT_LIMITS.email).toLowerCase();

export const ClosestFriendsLimitSchema = z.number().int().min(1).max(50).optional();

export const UpdateUserProfileInputSchema = z.object({
  firstname: z.string().nonempty().max(INPUT_LIMITS.personName),
  lastname: z.string().nonempty().max(INPUT_LIMITS.personName),
  birthday: z.iso.date({ message: 'must be in format YYYY-MM-DD' }).optional(),
}) satisfies z.ZodType<UpdateUserProfileInput>;

export const SetSignupSourceInputSchema = z
  .object({
    source: z.enum(GqlSignupSource),
    detail: z.string().nullish(),
  })
  .superRefine((value, ctx) => {
    if (value.source !== GqlSignupSource.Other) {
      return;
    }

    const detail = value.detail?.trim() ?? '';
    if (detail.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['detail'],
        message: 'required when source is OTHER',
      });
      return;
    }

    if (detail.length > 200) {
      ctx.addIssue({
        code: 'custom',
        path: ['detail'],
        message: '200 characters maximum',
      });
    }
  }) satisfies z.ZodType<SetSignupSourceInput>;

export function toDomainSignupSource(source: GqlSignupSource): SignupSource {
  return match(source)
    .with(GqlSignupSource.Google, () => SignupSource.GOOGLE)
    .with(GqlSignupSource.Friends, () => SignupSource.FRIENDS)
    .with(GqlSignupSource.Social, () => SignupSource.SOCIAL)
    .with(GqlSignupSource.Other, () => SignupSource.OTHER)
    .exhaustive();
}

export const RegisterUserInputSchema = z.object({
  firstname: z.string().nonempty().max(INPUT_LIMITS.personName),
  lastname: z.string().nonempty().max(INPUT_LIMITS.personName),
  email: z.email().toLowerCase(),
  password: PasswordSchema,
  birthday: z.iso.date({ message: 'must be in format YYYY-MM-DD' }).optional(),
}) satisfies z.ZodType<RegisterUserInput>;

export const LinkUserToGoogleInputSchema = z.object({
  code: z.string(),
}) satisfies z.ZodType<LinkUserToGoogleInput>;

export const ChangeUserPasswordInputSchema = z.object({
  oldPassword: PasswordSchema,
  newPassword: PasswordSchema,
}) satisfies z.ZodType<ChangeUserPasswordInput>;

export const UpdateUserPictureFromAccountInputSchema = z.object({
  accountId: z.string().transform(val => val as UserAccountId),
}) satisfies z.ZodType<UpdateUserPictureFromAccountInput>;

/** The spaces are those of a code copied from the email. */
export const VerifyEmailInputSchema = z.object({
  verificationCode: z
    .string()
    .max(20)
    .transform(code => code.replaceAll(/\s/g, ''))
    .pipe(z.string().regex(/^\d{6}$/)),
}) satisfies z.ZodType<VerifyEmailInput>;

const IdentityProofSchema = z.object({
  password: z.string().nonempty().optional(),
  googleCode: z.string().nonempty().optional(),
});

export const RequestEmailChangeInputSchema = IdentityProofSchema.extend({
  newEmail: z.email().max(INPUT_LIMITS.email).toLowerCase(),
}) satisfies z.ZodType<RequestEmailChangeInput>;

export const DeleteAccountInputSchema = IdentityProofSchema satisfies z.ZodType<DeleteAccountInput>;

export const ConfirmEmailChangeInputSchema = z.object({
  newEmail: z.email().toLowerCase(),
  token: z.string().nonempty(),
}) satisfies z.ZodType<ConfirmEmailChangeInput>;

export const RefuseEmailChangeInputSchema = z.object({
  token: z.string().nonempty(),
}) satisfies z.ZodType<RefuseEmailChangeInput>;

export const SendResetPasswordEmailInputSchema = z.object({
  email: z.email().toLowerCase(),
}) satisfies z.ZodType<SendResetPasswordEmailInput>;

export const ResetPasswordInputSchema = z.object({
  email: z.email().toLowerCase(),
  token: z.string().nonempty(),
  newPassword: PasswordSchema,
}) satisfies z.ZodType<ResetPasswordInput>;

export const RevokeSessionInputSchema = z.object({
  sessionId: UserSessionIdSchema,
}) satisfies z.ZodType<RevokeSessionInput>;
