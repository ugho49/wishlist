import { useSyncExternalStore } from 'react';

const LS_PARTNER_LINKS_OFF = 'wl_partner_links_off';

const listeners = new Set<() => void>();

const readEnabled = (): boolean => {
  try {
    return localStorage.getItem(LS_PARTNER_LINKS_OFF) !== 'true';
  } catch {
    return true;
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

/** Kept on the device, not on the account: visitors without an account see the links too. */
export const setPartnerLinksEnabled = (enabled: boolean) => {
  try {
    if (enabled) localStorage.removeItem(LS_PARTNER_LINKS_OFF);
    else localStorage.setItem(LS_PARTNER_LINKS_OFF, 'true');
  } catch {
    // Ignore if localStorage is unavailable
  }
  for (const listener of listeners) listener();
};

export const usePartnerLinksEnabled = () => useSyncExternalStore(subscribe, readEnabled);
