import type { EventId, ICurrentUser } from '@wishlist/common';
import type { SecretSanta } from '../../domain/model/secret-santa.model';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { Injectable } from '@znight/core';

import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { showSecretSantasTo } from '../show-secret-santas-to';

export type GetSecretSantasByEventIdsInput = {
  currentUser: ICurrentUser;
  eventIds: EventId[];
};

@Injectable()
export class GetSecretSantasByEventIdsUseCase {
  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly eventRepository: EventRepository,
  ) {}

  async execute(query: GetSecretSantasByEventIdsInput): Promise<Map<EventId, SecretSanta>> {
    const secretSantas = await showSecretSantasTo({
      currentUser: query.currentUser,
      secretSantas: await this.secretSantaRepository.findByEventIds(query.eventIds),
      eventRepository: this.eventRepository,
    });

    return new Map(secretSantas.map(secretSanta => [secretSanta.eventId, secretSanta]));
  }
}
