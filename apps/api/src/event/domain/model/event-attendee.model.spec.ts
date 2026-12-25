import { EventAttendeeBuilder } from '../../../../test-utils/builders/event-attendee.builder';
import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { AttendeeRole } from '../attendee-role.enum';
import { LEFT_ATTENDEE_NAME, WISHLIST_REMINDER_COOLDOWN_IN_HOURS } from './event-attendee.model';
import { describe, expect, it } from 'bun:test';

const ONE_HOUR_IN_MS = 60 * 60 * 1000;

describe('EventAttendee', () => {
  describe('wishlist reminder', () => {
    const now = new Date('2026-12-01T10:00:00.000Z');
    const attendee = new EventAttendeeBuilder().withUser(new UserBuilder().build()).build();

    it('can be reminded when never reminded before', () => {
      expect(attendee.lastRemindedAt).toBeUndefined();
      expect(attendee.canBeRemindedAt(now)).toBe(true);
    });

    it('stores the reminder date', () => {
      const reminded = attendee.remind(now);

      expect(reminded.lastRemindedAt).toEqual(now);
      expect(reminded.id).toBe(attendee.id);
      expect(reminded.user).toBe(attendee.user);
      expect(attendee.lastRemindedAt).toBeUndefined();
    });

    it('cannot be reminded again during the cooldown', () => {
      const reminded = attendee.remind(now);
      const justBeforeCooldownEnd = new Date(now.getTime() + WISHLIST_REMINDER_COOLDOWN_IN_HOURS * ONE_HOUR_IN_MS - 1);

      expect(reminded.canBeRemindedAt(justBeforeCooldownEnd)).toBe(false);
      expect(() => reminded.remind(justBeforeCooldownEnd)).toThrow('Attendee was reminded too recently');
    });

    it('can be reminded again once the cooldown is over', () => {
      const reminded = attendee.remind(now);
      const cooldownEnd = new Date(now.getTime() + WISHLIST_REMINDER_COOLDOWN_IN_HOURS * ONE_HOUR_IN_MS);

      expect(reminded.canBeRemindedAt(cooldownEnd)).toBe(true);
      expect(reminded.remind(cooldownEnd).lastRemindedAt).toEqual(cooldownEnd);
    });

    it('reminds someone without an account only once', () => {
      const pending = new EventAttendeeBuilder().withPendingEmail('pending@test.fr').build();
      const aMonthLater = new Date(now.getTime() + 30 * 24 * ONE_HOUR_IN_MS);

      expect(pending.canBeRemindedAt(now)).toBe(true);
      expect(pending.remind(now).canBeRemindedAt(aMonthLater)).toBe(false);
    });

    it('keeps the reminder date when a pending attendee signs up', () => {
      const pending = new EventAttendeeBuilder().withPendingEmail('pending@test.fr').build().remind(now);

      const converted = pending.convertTemporaryAttendeeToUser(new UserBuilder().build());

      expect(converted.lastRemindedAt).toEqual(now);
    });
  });

  describe('leave', () => {
    const now = new Date('2026-12-01T10:00:00.000Z');

    it('keeps a place in the event, and nothing about the person', () => {
      const attendee = new EventAttendeeBuilder().withUser(new UserBuilder().build()).asAdmin().build().remind(now);

      const left = attendee.leave(now);

      expect({ ...left }).toEqual({
        id: attendee.id,
        eventId: attendee.eventId,
        role: AttendeeRole.PARTICIPANT,
        leftAt: now,
        user: undefined,
        pendingEmail: undefined,
        pendingName: undefined,
        lastRemindedAt: undefined,
      });
      expect(left.hasLeft()).toBe(true);
      expect(left.getFullNameOrPendingEmail()).toBe(LEFT_ATTENDEE_NAME);
      expect(left.canBeRemindedAt(now)).toBe(false);
    });
  });
});
