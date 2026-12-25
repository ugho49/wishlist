import { emailVerificationOf } from './email-verification';

const createdAt = '2026-12-20T09:00:00.000Z';

describe('emailVerificationOf', () => {
  it.each([null, undefined])('should be unverified without a date (%s)', emailVerifiedAt => {
    expect(emailVerificationOf({ emailVerifiedAt, createdAt })).toEqual({ status: 'unverified' });
  });

  it('should give the date when the address was proven after the sign-up', () => {
    const verification = emailVerificationOf({ emailVerifiedAt: '2026-12-25T12:00:00.000Z', createdAt });

    expect(verification).toEqual({ status: 'verified', date: expect.stringContaining('25') });
  });

  it('should not give the sign-up as a proof date when no code was asked', () => {
    expect(emailVerificationOf({ emailVerifiedAt: createdAt, createdAt })).toEqual({ status: 'verified-at-sign-up' });
  });
});
