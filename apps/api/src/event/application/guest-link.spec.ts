import type { EventAttendeeRepository } from '../domain/repository/event-attendee.repository';

import { NotFoundException } from '@znight/http';

import { EventAttendeeBuilder } from '../../../test-utils/builders/event-attendee.builder';
import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { createLinkSigner } from '../../../test-utils/mail-footers';
import { createMock } from '../../../test-utils/mocks';
import { GuestLink } from './guest-link';
import { describe, expect, it } from 'bun:test';

describe('GuestLink', () => {
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const signer = createLinkSigner();
  const guestLink = new GuestLink(signer, attendeeRepository);

  const guest = new EventAttendeeBuilder().withPendingEmail('tom@test.fr').build();
  const token = signer.sign('guest', guest.id);

  it('should open on the address of the guest', async () => {
    attendeeRepository.findById.mockResolvedValueOnce(guest);

    expect(await guestLink.openOrFail(token)).toBe('tom@test.fr');
    expect(attendeeRepository.findById).toHaveBeenCalledWith(guest.id);
  });

  it('should refuse a token that was not signed here', async () => {
    await expect(guestLink.openOrFail(`${guest.id}.forged`)).rejects.toThrow(NotFoundException);
    expect(attendeeRepository.findById).not.toHaveBeenCalled();
  });

  it.each([
    ['removed since', undefined],
    ['given to an account', new EventAttendeeBuilder().withUser(new UserBuilder().build()).build()],
    ['erased but for its place in a draw', guest.leave(new Date())],
  ])('should no longer open once the invitation is %s', async (_, attendee) => {
    attendeeRepository.findById.mockResolvedValueOnce(attendee);

    await expect(guestLink.openOrFail(token)).rejects.toThrow(NotFoundException);
  });
});
