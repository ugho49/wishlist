import { Query, Resolver } from '@znight/graphql';

import { Public } from '../../auth/infrastructure/decorators/public.metadata';
import { type PartnerProgram } from '../../gql/generated-types';
import { PartnerLinks } from '../partner-links';

@Resolver()
export class PartnerResolver {
  constructor(private readonly partnerLinks: PartnerLinks) {}

  @Public()
  @Query()
  partnerProgram(): PartnerProgram {
    return {
      __typename: 'PartnerProgram',
      hasAmazon: this.partnerLinks.hasAmazon,
      networkShops: this.partnerLinks.networkShops,
      tipUrl: this.partnerLinks.tipUrl,
    };
  }
}
