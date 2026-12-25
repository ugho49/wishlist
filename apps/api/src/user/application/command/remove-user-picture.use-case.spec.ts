import type { UserRepository } from '../../domain/repository/user.repository';

import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BucketService } from '../../../core/bucket/bucket.service';
import { User } from '../../domain/model/user.model';
import { RemoveUserPictureUseCase } from './remove-user-picture.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RemoveUserPictureUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const bucketService = createMock<BucketService>();

  let useCase: RemoveUserPictureUseCase;
  let user: User;

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    userRepository.findByIdOrFail.mockResolvedValue(user);

    useCase = new RemoveUserPictureUseCase(userRepository, bucketService);
  });

  it('should remove pictures from the bucket and persist the user without a picture', async () => {
    await useCase.execute({ currentUser: toCurrentUser(user), userId: user.id });

    // The folder where `UpdateUserPictureUseCase` uploads
    expect(bucketService.removeIfExist).toHaveBeenCalledWith({ destination: `pictures/users/${user.id}/` });
    expect(userRepository.save).toHaveBeenCalledTimes(1);
    expect(userRepository.save.mock.calls[0]?.[0]?.pictureUrl).toBeUndefined();
  });

  describe('when the current user is an admin', () => {
    const admin = new UserBuilder().withEmail('admin@test.fr').asAdmin().build();

    it('should accept the picture of a user they manage', async () => {
      const target = new UserBuilder().withEmail('target@test.fr').build();
      userRepository.findByIdOrFail.mockResolvedValueOnce(target);

      await useCase.execute({ currentUser: toCurrentUser(admin), userId: target.id });

      expect(userRepository.save).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['another admin', new UserBuilder().withEmail('other-admin@test.fr').asAdmin().build()],
      ['the super-admin', new UserBuilder().withEmail('super@test.fr').asSuperAdmin().build()],
    ])('should reject the picture of %s', async (_, target) => {
      userRepository.findByIdOrFail.mockResolvedValueOnce(target);

      await expect(useCase.execute({ currentUser: toCurrentUser(admin), userId: target.id })).rejects.toThrow(
        ForbiddenException,
      );
      expect(bucketService.removeIfExist).not.toHaveBeenCalled();
      expect(userRepository.save).not.toHaveBeenCalled();
    });
  });
});
