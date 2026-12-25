import { Args, Mutation, Query, Resolver } from '@znight/graphql';
import { DateTime } from 'luxon';

import { Public } from '../../../auth/infrastructure/decorators/public.metadata';
import { RateLimit } from '../../../auth/infrastructure/decorators/rate-limit.decorator';
import { SignedLinkTokenSchema } from '../../../core/graphql/common-type.schema';
import { type EraseGuestResult, type GetGuestInvitationsResult } from '../../../gql/generated-types';
import { EraseGuestUseCase } from '../../application/command/erase-guest.use-case';
import { GetGuestInvitationsUseCase } from '../../application/query/get-guest-invitations.use-case';

/** What someone invited without an account can do from the foot of their emails. */
@Resolver()
@Public()
export class GuestResolver {
  constructor(
    private readonly getGuestInvitationsUseCase: GetGuestInvitationsUseCase,
    private readonly eraseGuestUseCase: EraseGuestUseCase,
  ) {}

  @Query()
  @RateLimit('emailLink')
  async guestInvitations(@Args('token', SignedLinkTokenSchema) token: string): Promise<GetGuestInvitationsResult> {
    const invitations = await this.getGuestInvitationsUseCase.execute({ token });

    return {
      __typename: 'GuestInvitations',
      invitations: invitations.map(invitation => ({
        __typename: 'GuestInvitation',
        ...invitation,
        eventDate: DateTime.fromJSDate(invitation.eventDate).toISODate() ?? '',
      })),
    };
  }

  @Mutation()
  @RateLimit('emailLink')
  async eraseGuest(@Args('token', SignedLinkTokenSchema) token: string): Promise<EraseGuestResult> {
    await this.eraseGuestUseCase.execute({ token });
    return { __typename: 'VoidOutput', success: true };
  }
}
