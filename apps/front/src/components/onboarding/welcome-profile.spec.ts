import { describe, expect, it } from 'vitest';

import { SignupSource } from '../../gql';
import { type WelcomeProfileForm, welcomeProfileSchema } from './welcome-profile';

const empty: WelcomeProfileForm = { birthday: '', source: null, detail: '' };
const isValid = (form: Partial<WelcomeProfileForm>) => welcomeProfileSchema.safeParse({ ...empty, ...form }).success;

describe('welcomeProfileSchema', () => {
  it('should accept no answer at all', () => {
    expect(isValid({})).toBe(true);
  });

  it('should reject a birthday to come', () => {
    expect(isValid({ birthday: '1995-04-12' })).toBe(true);
    expect(isValid({ birthday: '2995-04-12' })).toBe(false);
  });

  it('should ask for a word about another source', () => {
    expect(isValid({ source: SignupSource.Friends })).toBe(true);
    expect(isValid({ source: SignupSource.Other })).toBe(false);
    expect(isValid({ source: SignupSource.Other, detail: 'Un article' })).toBe(true);
  });
});
