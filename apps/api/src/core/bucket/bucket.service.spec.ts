import type { UserId } from '@wishlist/common';

import { uuid } from '@wishlist/common';

import { BucketMockService } from './bucket.mock.service';
import { afterEach, describe, expect, it, spyOn } from 'bun:test';

describe('BucketService', () => {
  const bucketService = new BucketMockService();
  const userId = uuid() as UserId;
  const removeIfExist = spyOn(bucketService, 'removeIfExist');

  afterEach(() => {
    removeIfExist.mockClear();
  });

  it('should remove the pictures of a user from where they are uploaded, and from where they were in the past', async () => {
    await bucketService.removeUserPictures(userId);

    const folders = removeIfExist.mock.calls.map(([{ destination }]) => destination);
    expect(folders).toEqual([`pictures/${userId}/`, `pictures/users/${userId}/`]);
    expect(folders.some(folder => bucketService.newUserPictureDestination(userId).startsWith(folder))).toBe(true);
  });

  it('should never give the same address twice', () => {
    expect(bucketService.newUserPictureDestination(userId)).not.toBe(bucketService.newUserPictureDestination(userId));
  });
});
