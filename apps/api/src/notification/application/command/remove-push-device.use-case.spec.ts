import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type PushSubscriptionId, uuid } from '@wishlist/common';
import { NotFoundException } from '@znight/http';

import { PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { type User } from '../../../user/domain/model/user.model';
import { type PushSubscription } from '../../domain/model/push-subscription.model';
import { RemovePushDeviceUseCase } from './remove-push-device.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RemovePushDeviceUseCase', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();

  let useCase: RemovePushDeviceUseCase;
  let user: User;
  let device: PushSubscription;

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();
    device = new PushSubscriptionBuilder().withUserId(user.id).build();

    pushSubscriptionRepository.findById.mockResolvedValue(device);

    useCase = new RemovePushDeviceUseCase(pushSubscriptionRepository);
  });

  it('should reject an unknown device', async () => {
    pushSubscriptionRepository.findById.mockResolvedValueOnce(undefined);
    const deviceId = uuid() as PushSubscriptionId;

    await expect(useCase.execute({ currentUser: toCurrentUser(user), deviceId })).rejects.toThrow(NotFoundException);
    expect(pushSubscriptionRepository.findById).toHaveBeenCalledWith(deviceId);
    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject the device of another user as unknown', async () => {
    const other = new UserBuilder().build();
    const otherDevice = new PushSubscriptionBuilder().withUserId(other.id).build();
    pushSubscriptionRepository.findById.mockResolvedValueOnce(otherDevice);

    await expect(useCase.execute({ currentUser: toCurrentUser(user), deviceId: otherDevice.id })).rejects.toThrow(
      NotFoundException,
    );
    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });

  it('should delete a device of the user', async () => {
    await useCase.execute({ currentUser: toCurrentUser(user), deviceId: device.id });

    expect(pushSubscriptionRepository.delete).toHaveBeenCalledWith(device.id);
  });
});
