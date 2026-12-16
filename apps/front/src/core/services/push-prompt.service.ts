import type { UserId } from '@wishlist/common';

const LS_PUSH_PROMPT_PREFIX = 'wl_push_prompt_';
const DAY_IN_MS = 24 * 60 * 60 * 1000;
/** "Plus tard" twice, then the prompt waits a month: the profile tab still lets the user turn push on. */
const SNOOZE_DAYS = [7, 7, 30];

type PushPromptState = {
  snoozedUntil?: number;
  dismissCount?: number;
  turnedOff?: boolean;
};

/** Remembers on this device when the mobile push prompt may come back. */
export class PushPromptService {
  private readonly lsKey: string;

  constructor(userId: UserId) {
    this.lsKey = `${LS_PUSH_PROMPT_PREFIX}${userId}`;
  }

  shouldPrompt(now = Date.now()): boolean {
    const { snoozedUntil, turnedOff } = this.read();
    return !turnedOff && (snoozedUntil === undefined || snoozedUntil <= now);
  }

  /** "Plus tard": back in a week, a month from the third time. */
  snooze(now = Date.now()): void {
    const state = this.read();
    const dismissCount = (state.dismissCount ?? 0) + 1;
    const days = SNOOZE_DAYS[Math.min(dismissCount, SNOOZE_DAYS.length) - 1] ?? 30;
    this.write({ ...state, dismissCount, snoozedUntil: now + days * DAY_IN_MS });
  }

  /** Push turned off from the profile: the prompt must not ask again on this device. */
  markTurnedOff(): void {
    this.write({ ...this.read(), turnedOff: true });
  }

  clearTurnedOff(): void {
    this.write({ ...this.read(), turnedOff: false });
  }

  private read(): PushPromptState {
    try {
      return (JSON.parse(localStorage.getItem(this.lsKey) || '{}') || {}) as PushPromptState;
    } catch {
      return {};
    }
  }

  private write(state: PushPromptState): void {
    localStorage.setItem(this.lsKey, JSON.stringify(state));
  }
}
