import type { UserId } from '@wishlist/common';

import { PushPromptService } from './push-prompt.service';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 16, 9, 0, 0);

describe('PushPromptService', () => {
  const userId = 'user-1' as UserId;

  beforeEach(() => {
    localStorage.clear();
  });

  it('should not be snoozed before any dismissal', () => {
    expect(new PushPromptService(userId).shouldPrompt(NOW)).toBe(true);
  });

  it('should come back a week after the first dismissal', () => {
    const service = new PushPromptService(userId);

    service.snooze(NOW);

    expect(service.shouldPrompt(NOW + 6 * DAY_IN_MS)).toBe(false);
    expect(service.shouldPrompt(NOW + 7 * DAY_IN_MS + 1)).toBe(true);
  });

  it('should wait a month from the third dismissal', () => {
    const service = new PushPromptService(userId);

    service.snooze(NOW);
    service.snooze(NOW);
    service.snooze(NOW);

    expect(service.shouldPrompt(NOW + 29 * DAY_IN_MS)).toBe(false);
    expect(service.shouldPrompt(NOW + 30 * DAY_IN_MS + 1)).toBe(true);
  });

  it('should never prompt again once push was turned off on purpose, until it is turned on', () => {
    const service = new PushPromptService(userId);

    service.markTurnedOff();
    expect(service.shouldPrompt(NOW + 365 * DAY_IN_MS)).toBe(false);

    service.clearTurnedOff();
    expect(service.shouldPrompt(NOW)).toBe(true);
  });

  it('should keep one state per user', () => {
    new PushPromptService(userId).snooze(NOW);

    expect(new PushPromptService('user-2' as UserId).shouldPrompt(NOW)).toBe(true);
  });

  it('should ignore a corrupted value', () => {
    localStorage.setItem('wl_push_prompt_user-1', '{not json');

    expect(new PushPromptService(userId).shouldPrompt(NOW)).toBe(true);
  });
});
