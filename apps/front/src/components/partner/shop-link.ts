export type ShopLinkTarget = {
  url?: string | null;
  /** The same page through our partner program, null when the shop has none. */
  partnerUrl?: string | null;
};

/** Where the link of a wish goes, and how: undefined when the wish has no link. */
export const resolveShopLink = ({ url, partnerUrl }: ShopLinkTarget, partnerLinksEnabled: boolean) => {
  if (!url) return;

  if (partnerUrl && partnerLinksEnabled) {
    // The shop has to see that the visit comes from us, so no `noreferrer`: browsers only send it our domain
    return { href: partnerUrl, rel: 'noopener sponsored', isPartner: true };
  }

  return { href: url, rel: 'noopener noreferrer', isPartner: false };
};
