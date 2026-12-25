import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';

import {
  emptySecretSantaForm,
  nextChristmasEve,
  secretSantaFormSchema,
  toSecretSantaInput,
} from './secret-santa-draft';

const localDate = (year: number, month: number, day: number, hour = 0) =>
  DateTime.local(year, month, day, hour) as DateTime<true>;

const form = (overrides: object = {}) => ({ ...emptySecretSantaForm(), ...overrides });

describe('secret santa form', () => {
  it('is ready to submit as it opens', () => {
    const parsed = secretSantaFormSchema.parse(form());

    expect(toSecretSantaInput(parsed)).toMatchObject({ organizerParticipates: true, participants: [] });
  });

  it('ignores the empty rows and keeps the others', () => {
    const parsed = secretSantaFormSchema.parse(
      form({
        budget: '20',
        participants: [
          { name: 'Léa', email: ' Lea@Test.fr ' },
          { name: '', email: '' },
          { name: '', email: 'tom@test.fr' },
        ],
      }),
    );

    expect(toSecretSantaInput(parsed)).toMatchObject({
      budget: 20,
      participants: [
        { name: 'Léa', email: 'lea@test.fr' },
        { name: undefined, email: 'tom@test.fr' },
      ],
    });
  });

  it.each([
    ['a name without its email', { participants: [{ name: 'Léa', email: '' }] }],
    ['a wrong email', { participants: [{ name: '', email: 'lea@' }] }],
    ['a date in the past', { eventDate: '2020-12-24' }],
    ['a budget with cents', { budget: '12,5' }],
    ['no title', { title: ' ' }],
  ])('refuses %s', (_, overrides) => {
    expect(secretSantaFormSchema.safeParse(form(overrides)).success).toBe(false);
  });

  it('proposes the next Christmas Eve', () => {
    expect(nextChristmasEve(localDate(2026, 12, 24, 18))).toBe('2026-12-24');
    expect(nextChristmasEve(localDate(2026, 12, 25))).toBe('2027-12-24');
  });
});
