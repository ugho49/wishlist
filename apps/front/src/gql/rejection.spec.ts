import { describe, expect, it } from 'vitest';

import { BusinessRuleCode } from './__generated__/types';
import { rejectionMessage } from './rejection';

describe('rejectionMessage', () => {
  it('explains a business rule from its code', () => {
    expect(
      rejectionMessage({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.EventHasWishlists }),
    ).toContain('Des listes sont encore liées');
  });

  it('tells apart a session that ended and missing rights', () => {
    expect(rejectionMessage({ __typename: 'UnauthorizedRejection' })).toContain('session');
    expect(rejectionMessage({ __typename: 'ForbiddenRejection' })).toContain('droits');
  });
});
