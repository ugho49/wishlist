import type { PartnerPreference } from './partner-preference';

export type ShopLinkTarget = {
  url?: string | null;
  /** The same page through a partner program, null when the shop has none. */
  partnerLink?: { url: string; needsConsent: boolean } | null;
};

/** Where the link of a wish goes, and how: undefined when the wish has no link. */
export const resolveShopLink = ({ url, partnerLink }: ShopLinkTarget, preference: PartnerPreference) => {
  if (!url) return;

  if (partnerLink && preference.enabled && (!partnerLink.needsConsent || preference.cookieAccepted)) {
    // The shop has to see that the visit comes from us, so no `noreferrer`: browsers only send it our domain
    return { href: partnerLink.url, rel: 'noopener sponsored', isPartner: true };
  }

  return { href: url, rel: 'noopener noreferrer', isPartner: false };
};
