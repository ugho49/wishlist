import type { ICurrentUser } from '@wishlist/common';
import type { SecretSanta } from '../../domain/model/secret-santa.model';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { Injectable } from '@znight/core';

import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { showSecretSantasTo } from '../show-secret-santas-to';

export type GetMySecretSantasInput = {
  currentUser: ICurrentUser;
  pageNumber: number;
  pageSize: number;
};

export type GetMySecretSantasOutput = {
  secretSantas: SecretSanta[];
  totalCount: number;
};

@Injectable()
export class GetMySecretSantasUseCase {
  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly eventRepository: EventRepository,
  ) {}

  async execute(input: GetMySecretSantasInput): Promise<GetMySecretSantasOutput> {
    const skip = (input.pageNumber - 1) * input.pageSize;

    const { secretSantas, totalCount } = await this.secretSantaRepository.findVisibleForUserPaginated({
      userId: input.currentUser.id,
      pagination: { take: input.pageSize, skip },
    });

    return {
      secretSantas: await showSecretSantasTo({
        currentUser: input.currentUser,
        secretSantas,
        eventRepository: this.eventRepository,
      }),
      totalCount,
    };
  }
}
