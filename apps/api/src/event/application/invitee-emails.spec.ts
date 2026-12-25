import type { UserRepository } from '../../user/domain/repository/user.repository';

import { NotFoundException } from '@znight/http';

import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { createMock } from '../../../test-utils/mocks';
import { InviteeEmails } from './invitee-emails';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('InviteeEmails', () => {
  const userRepository = createMock<UserRepository>();
  const inviteeEmails = new InviteeEmails(userRepository);
  const organizer = new UserBuilder().build();
  const friend = new UserBuilder().withEmail('friend@test.fr').build();

  beforeEach(() => {
    mock.clearAllMocks();
  });

  it('should keep the order of the invitees', async () => {
    userRepository.findInCircle.mockResolvedValueOnce([friend]);

    await expect(
      inviteeEmails.resolve(organizer.id, [{ email: 'a@test.fr' }, { userId: friend.id }, { email: 'b@test.fr' }]),
    ).resolves.toEqual(['a@test.fr', 'friend@test.fr', 'b@test.fr']);
    expect(userRepository.findInCircle).toHaveBeenCalledWith({ userId: organizer.id, ids: [friend.id] }, undefined);
  });

  it('should not search for anyone when only emails are given', async () => {
    await expect(inviteeEmails.resolve(organizer.id, [{ email: 'a@test.fr' }])).resolves.toEqual(['a@test.fr']);
    expect(userRepository.findInCircle).not.toHaveBeenCalled();
  });

  it('should refuse the id of someone outside of the circle', async () => {
    userRepository.findInCircle.mockResolvedValueOnce([]);

    await expect(inviteeEmails.resolve(organizer.id, [{ userId: friend.id }])).rejects.toThrow(NotFoundException);
  });
});
