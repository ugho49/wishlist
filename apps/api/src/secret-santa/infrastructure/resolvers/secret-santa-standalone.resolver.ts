import type { EventId, ICurrentUser, SecretSantaId } from '@wishlist/common';

import { Args, Mutation, Query, Resolver } from '@znight/graphql';
import { DateTime } from 'luxon';

import { Authenticated, Public } from '../../../auth/infrastructure/decorators/public.metadata';
import { CurrentUser } from '../../../auth/infrastructure/decorators/user.decorator';
import { FlagSchema } from '../../../core/graphql/common-type.schema';
import { EventIdSchema, SecretSantaIdSchema } from '../../../core/graphql/id.schema';
import {
  type CreateStandaloneSecretSantaInput,
  type CreateStandaloneSecretSantaResult,
  type GetSecretSantaGuestDrawResult,
  type GetSecretSantaInvitationResult,
  type InviteSecretSantaParticipantsResult,
  type JoinSecretSantaResult,
  type OpenMySecretSantaWishlistResult,
  type SecretSantaParticipantInput,
  type SetSecretSantaJoinLinkResult,
} from '../../../gql/generated-types';
import { wishlistMapper } from '../../../wishlist/infrastructure/wishlist.mapper';
import { CreateStandaloneSecretSantaUseCase } from '../../application/command/create-standalone-secret-santa.use-case';
import { InviteSecretSantaParticipantsUseCase } from '../../application/command/invite-secret-santa-participants.use-case';
import { JoinSecretSantaUseCase } from '../../application/command/join-secret-santa.use-case';
import { OpenMySecretSantaWishlistUseCase } from '../../application/command/open-my-secret-santa-wishlist.use-case';
import { SetSecretSantaJoinLinkUseCase } from '../../application/command/set-secret-santa-join-link.use-case';
import { GetSecretSantaDrawByTokenUseCase } from '../../application/query/get-secret-santa-draw-by-token.use-case';
import { GetSecretSantaInvitationUseCase } from '../../application/query/get-secret-santa-invitation.use-case';
import { secretSantaMapper } from '../secret-santa.mapper';
import {
  CreateStandaloneSecretSantaInputSchema,
  LinkTokenSchema,
  SecretSantaParticipantsSchema,
} from '../secret-santa.schema';

const toInvitee = (participant: SecretSantaParticipantInput) => ({
  email: participant.email,
  name: participant.name || undefined,
});

const toIsoDate = (date: Date) => DateTime.fromJSDate(date).toISODate() ?? '';

/** The Secret Santas organized on their own, without an event. */
@Resolver()
@Authenticated()
export class SecretSantaStandaloneResolver {
  constructor(
    private readonly createStandaloneSecretSantaUseCase: CreateStandaloneSecretSantaUseCase,
    private readonly inviteSecretSantaParticipantsUseCase: InviteSecretSantaParticipantsUseCase,
    private readonly setSecretSantaJoinLinkUseCase: SetSecretSantaJoinLinkUseCase,
    private readonly joinSecretSantaUseCase: JoinSecretSantaUseCase,
    private readonly openMySecretSantaWishlistUseCase: OpenMySecretSantaWishlistUseCase,
    private readonly getSecretSantaInvitationUseCase: GetSecretSantaInvitationUseCase,
    private readonly getSecretSantaDrawByTokenUseCase: GetSecretSantaDrawByTokenUseCase,
  ) {}

  @Query()
  @Public()
  async secretSantaInvitation(@Args('token', LinkTokenSchema) token: string): Promise<GetSecretSantaInvitationResult> {
    const invitation = await this.getSecretSantaInvitationUseCase.execute({ token });
    return { __typename: 'SecretSantaInvitation', ...invitation, eventDate: toIsoDate(invitation.eventDate) };
  }

  @Query()
  @Public()
  async secretSantaGuestDraw(@Args('token', LinkTokenSchema) token: string): Promise<GetSecretSantaGuestDrawResult> {
    const draw = await this.getSecretSantaDrawByTokenUseCase.execute({ token });
    return { __typename: 'SecretSantaGuestDraw', ...draw, eventDate: toIsoDate(draw.eventDate) };
  }

  @Mutation()
  async createStandaloneSecretSanta(
    @Args('input', CreateStandaloneSecretSantaInputSchema) input: CreateStandaloneSecretSantaInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<CreateStandaloneSecretSantaResult> {
    const { secretSanta } = await this.createStandaloneSecretSantaUseCase.execute({
      currentUser,
      title: input.title,
      eventDate: new Date(input.eventDate),
      description: input.description ?? undefined,
      budget: input.budget ?? undefined,
      organizerParticipates: input.organizerParticipates ?? true,
      participants: input.participants.map(toInvitee),
    });

    return secretSantaMapper.toGqlSecretSanta(secretSanta);
  }

  @Mutation()
  async inviteSecretSantaParticipants(
    @Args('id', SecretSantaIdSchema) id: SecretSantaId,
    @Args('participants', SecretSantaParticipantsSchema) participants: SecretSantaParticipantInput[],
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<InviteSecretSantaParticipantsResult> {
    const { users } = await this.inviteSecretSantaParticipantsUseCase.execute({
      currentUser,
      secretSantaId: id,
      participants: participants.map(toInvitee),
    });

    return { __typename: 'AddSecretSantaUsersOutput', users: users.map(secretSantaMapper.toGqlSecretSantaUser) };
  }

  @Mutation()
  async setSecretSantaJoinLink(
    @Args('id', SecretSantaIdSchema) id: SecretSantaId,
    @Args('isOpen', FlagSchema) isOpen: boolean,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<SetSecretSantaJoinLinkResult> {
    await this.setSecretSantaJoinLinkUseCase.execute({ currentUser, secretSantaId: id, isOpen });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async joinSecretSanta(
    @Args('token', LinkTokenSchema) token: string,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<JoinSecretSantaResult> {
    const { eventId } = await this.joinSecretSantaUseCase.execute({ currentUser, token });
    return { __typename: 'JoinSecretSantaOutput', eventId };
  }

  @Mutation()
  async openMySecretSantaWishlist(
    @Args('eventId', EventIdSchema) eventId: EventId,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<OpenMySecretSantaWishlistResult> {
    const wishlist = await this.openMySecretSantaWishlistUseCase.execute({ currentUser, eventId });
    return wishlistMapper.toGqlWishlist({ wishlist });
  }
}
