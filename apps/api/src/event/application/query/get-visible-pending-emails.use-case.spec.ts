import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { EventAttendeeBuilder } from '../../../../test-utils/builders/event-attendee.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { GetVisiblePendingEmailsUseCase } from './get-visible-pending-emails.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetVisiblePendingEmailsUseCase', () => {
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const useCase = new GetVisiblePendingEmailsUseCase(attendeeRepository);
  const viewer = new UserBuilder().build();
  const guest = new EventAttendeeBuilder().withPendingEmail('guest@test.fr').build();
  const member = new EventAttendeeBuilder().withUser(new UserBuilder().build()).build();

  beforeEach(() => {
    mock.clearAllMocks();
  });

  it('should only give the addresses that the user may see', async () => {
    const visible = new Map([[guest.id, 'guest@test.fr']]);
    attendeeRepository.findPendingEmailsVisibleTo.mockResolvedValueOnce(visible);

    await expect(useCase.execute({ currentUser: toCurrentUser(viewer), attendeeIds: [guest.id] })).resolves.toBe(
      visible,
    );
    expect(attendeeRepository.findPendingEmailsVisibleTo).toHaveBeenCalledWith(viewer.id, [guest.id]);
    expect(attendeeRepository.findByIds).not.toHaveBeenCalled();
  });

  it('should give every address to an admin of the site, and nothing for someone with an account', async () => {
    attendeeRepository.findByIds.mockResolvedValueOnce([guest, member]);

    await expect(
      useCase.execute({
        currentUser: { ...toCurrentUser(viewer), isAdmin: true },
        attendeeIds: [guest.id, member.id],
      }),
    ).resolves.toEqual(new Map([[guest.id, 'guest@test.fr']]));
    expect(attendeeRepository.findPendingEmailsVisibleTo).not.toHaveBeenCalled();
  });
});
