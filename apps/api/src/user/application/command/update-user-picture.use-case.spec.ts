import type { UserRepository } from '../../domain/repository/user.repository';

import { ForbiddenException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BucketService } from '../../../core/bucket/bucket.service';
import { User } from '../../domain/model/user.model';
import { UpdateUserPictureUseCase } from './update-user-picture.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('UpdateUserPictureUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const bucketService = createMock<BucketService>();

  let useCase: UpdateUserPictureUseCase;
  let user: User;
  const file = new File(['img'], 'picture.png', { type: 'image/png' });

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    userRepository.findByIdOrFail.mockResolvedValue(user);
    bucketService.newUserPictureDestination.mockReturnValue('pictures/new');
    bucketService.upload.mockResolvedValue('https://cdn/picture.png');

    useCase = new UpdateUserPictureUseCase(userRepository, bucketService);
  });

  it('should upload the picture and persist the public url', async () => {
    const result = await useCase.execute({ currentUser: toCurrentUser(user), userId: user.id, file });

    expect(result.pictureUrl).toBe('https://cdn/picture.png');
    expect(bucketService.upload.mock.calls).toMatchObject([[{ destination: 'pictures/new' }]]);
    expect(userRepository.save.mock.calls[0]?.[0]?.pictureUrl).toBe('https://cdn/picture.png');
  });

  it('should still upload when removing the existing picture fails', async () => {
    bucketService.removeUserPictures.mockRejectedValueOnce(new Error('bucket down'));

    const result = await useCase.execute({ currentUser: toCurrentUser(user), userId: user.id, file });

    expect(result.pictureUrl).toBe('https://cdn/picture.png');
    expect(userRepository.save).toHaveBeenCalledTimes(1);
  });

  describe('when the current user is an admin', () => {
    const admin = new UserBuilder().withEmail('admin@test.fr').asAdmin().build();

    it('should accept the picture of a user they manage', async () => {
      const target = new UserBuilder().withEmail('target@test.fr').build();
      userRepository.findByIdOrFail.mockResolvedValueOnce(target);

      await useCase.execute({ currentUser: toCurrentUser(admin), userId: target.id, file });

      expect(userRepository.save).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['another admin', new UserBuilder().withEmail('other-admin@test.fr').asAdmin().build()],
      ['the super-admin', new UserBuilder().withEmail('super@test.fr').asSuperAdmin().build()],
    ])('should reject the picture of %s', async (_, target) => {
      userRepository.findByIdOrFail.mockResolvedValueOnce(target);

      await expect(useCase.execute({ currentUser: toCurrentUser(admin), userId: target.id, file })).rejects.toThrow(
        ForbiddenException,
      );
      expect(bucketService.removeUserPictures).not.toHaveBeenCalled();
      expect(userRepository.save).not.toHaveBeenCalled();
    });
  });
});
