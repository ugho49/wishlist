import { useSyncExternalStore } from 'react';

const LS_KEY = 'wl_partner_links';
/** The CNIL recommends asking again after six months, whatever the answer was. */
const COOKIE_CHOICE_DURATION_IN_MS = 182 * 24 * 60 * 60 * 1000;

export type PartnerPreference = {
  /** Partner links are used, unless the visitor turned them off. */
  enabled: boolean;
  /** The visitor's answer about the cookie of the shop network; undefined until they answer. */
  cookieAccepted?: boolean;
};

type StoredPreference = { off?: boolean; cookie?: { accepted: boolean; at: number } };

const listeners = new Set<() => void>();

const readStored = (raw: string | null): StoredPreference => {
  try {
    return (JSON.parse(raw || '{}') || {}) as StoredPreference;
  } catch {
    return {};
  }
};

const readRaw = (): string | null => {
  try {
    return localStorage.getItem(LS_KEY);
  } catch {
    return null;
  }
};

export const readPartnerPreference = (now = Date.now()): PartnerPreference => {
  const { off, cookie } = readStored(readRaw());
  const isCurrent = cookie !== undefined && now - cookie.at < COOKIE_CHOICE_DURATION_IN_MS;

  return { enabled: !off, cookieAccepted: isCurrent ? cookie.accepted : undefined };
};

const update = (change: StoredPreference) => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ ...readStored(readRaw()), ...change }));
  } catch {
    // Ignore if localStorage is unavailable: the defaults apply
  }
  for (const listener of listeners) listener();
};

/** Kept on the device, not on the account: visitors without an account see the links too. */
export const setPartnerLinksEnabled = (enabled: boolean) => update({ off: !enabled });

export const setPartnerCookieAccepted = (accepted: boolean, now = Date.now()) =>
  update({ cookie: { accepted, at: now } });

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const usePartnerPreference = (): PartnerPreference => {
  // The raw text is the snapshot: it only changes when the preference does
  useSyncExternalStore(subscribe, readRaw);
  return readPartnerPreference();
};
