import type { BatchLoad } from '@znight/graphql';
import type { HttpContext } from '@znight/http';

import { type EventId } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { requireCurrentUser } from '../../auth/infrastructure/auth.context';
import { type SecretSanta } from '../../gql/generated-types';
import { GetSecretSantasByEventIdsUseCase } from '../application/query/get-secret-santas-by-event-ids.use-case';
import { secretSantaMapper } from './secret-santa.mapper';

/** The Secret Santa of each event, as seen by the current user. */
@Injectable({ scope: 'request' })
export class SecretSantasByEventId implements BatchLoad<EventId, SecretSanta | null> {
  constructor(
    private readonly getSecretSantasByEventIdsUseCase: GetSecretSantasByEventIdsUseCase,
    private readonly http: HttpContext,
  ) {}

  async load(eventIds: readonly EventId[]): Promise<readonly (SecretSanta | null)[]> {
    const secretSantaByEventId = await this.getSecretSantasByEventIdsUseCase.execute({
      currentUser: requireCurrentUser(this.http),
      eventIds: [...eventIds],
    });

    return eventIds.map(eventId => {
      const secretSanta = secretSantaByEventId.get(eventId);
      return secretSanta ? secretSantaMapper.toGqlSecretSanta(secretSanta) : null;
    });
  }
}
