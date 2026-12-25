import type { BusinessRuleCode as GqlBusinessRuleCode } from '../../gql/generated-types';

import { BadRequestException } from '@znight/http';

/** The values of the `BusinessRuleCode` enum of core/graphql/base.graphql, where a code is declared. */
export type BusinessRuleCode = `${GqlBusinessRuleCode}`;

/**
 * A domain business-rule violation that clients can act on programmatically.
 *
 * Extends BadRequestException so REST controllers keep returning 400 with the
 * message, while the GraphQL error plugin maps it to a typed
 * BusinessRuleRejection carrying the code.
 */
export class BusinessRuleException extends BadRequestException {
  constructor(
    public readonly code: BusinessRuleCode,
    message: string,
  ) {
    super(message);
  }
}
