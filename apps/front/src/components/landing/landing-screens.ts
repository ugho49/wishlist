import type { ResolvedTheme } from '../../theme/theme-preference';

import birthDesktopDark from '../../assets/landing/birth-desktop-dark.webp';
import birthDesktopLight from '../../assets/landing/birth-desktop-light.webp';
import birthPhoneDark from '../../assets/landing/birth-phone-dark.webp';
import birthPhoneLight from '../../assets/landing/birth-phone-light.webp';
import christmasDesktopDark from '../../assets/landing/christmas-desktop-dark.webp';
import christmasDesktopLight from '../../assets/landing/christmas-desktop-light.webp';
import christmasPhoneDark from '../../assets/landing/christmas-phone-dark.webp';
import christmasPhoneLight from '../../assets/landing/christmas-phone-light.webp';
import guestDesktopDark from '../../assets/landing/list-guest-desktop-dark.webp';
import guestDesktopLight from '../../assets/landing/list-guest-desktop-light.webp';
import guestPhoneDark from '../../assets/landing/list-guest-phone-dark.webp';
import guestPhoneLight from '../../assets/landing/list-guest-phone-light.webp';
import ownerPhoneDark from '../../assets/landing/list-owner-phone-dark.webp';
import ownerPhoneLight from '../../assets/landing/list-owner-phone-light.webp';
import secretSantaPhone from '../../assets/landing/secret-santa-phone.webp';
import weddingPhoneDark from '../../assets/landing/wedding-phone-dark.webp';
import weddingPhoneLight from '../../assets/landing/wedding-phone-light.webp';

/** One picture per theme, so that the screen shown is the one people get after signing up. */
export type Screenshot = Record<ResolvedTheme, string>;

/** Natural size of the screenshots, so the browser reserves the room before loading. */
export const PHONE_SIZE = { width: 780, height: 1688 };
export const DESKTOP_SIZE = { width: 1650, height: 1100 };

/** Real screens of the app, with invented people. A list seen by its owner never shows the reservations. */
export const SCREENS = {
  listOfOwner: { phone: { light: ownerPhoneLight, dark: ownerPhoneDark } },
  listOfGuest: {
    phone: { light: guestPhoneLight, dark: guestPhoneDark },
    desktop: { light: guestDesktopLight, dark: guestDesktopDark },
  },
  christmas: {
    phone: { light: christmasPhoneLight, dark: christmasPhoneDark },
    desktop: { light: christmasDesktopLight, dark: christmasDesktopDark },
  },
  /** At night in both themes, like the real one. */
  secretSanta: { phone: { light: secretSantaPhone, dark: secretSantaPhone } },
  wedding: { phone: { light: weddingPhoneLight, dark: weddingPhoneDark } },
  birth: {
    phone: { light: birthPhoneLight, dark: birthPhoneDark },
    desktop: { light: birthDesktopLight, dark: birthDesktopDark },
  },
} satisfies Record<string, { phone: Screenshot; desktop?: Screenshot }>;
