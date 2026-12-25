import type { UserRepository } from '../../domain/repository/user.repository';

import { Injectable } from '@znight/core';

import { User } from '../../domain/model/user.model';

export type GetUsersPaginatedInput = {
  criteria?: string;
  pageNumber: number;
  pageSize: number;
};

export type GetUsersPaginatedOutput = {
  users: User[];
  totalCount: number;
};

@Injectable()
export class GetUsersPaginatedUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(query: GetUsersPaginatedInput): Promise<GetUsersPaginatedOutput> {
    const { criteria, pageNumber, pageSize } = query;
    const skip = pageSize * (pageNumber - 1);

    const { users, totalCount } = await this.userRepository.findAllPaginated({
      criteria,
      pagination: { take: pageSize, skip },
    });

    return {
      users,
      totalCount,
    };
  }
}
