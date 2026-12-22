import type { ComponentProps } from 'react';

import { usePartnerLinksEnabled } from './partner-preference';
import { resolveShopLink, type ShopLinkTarget } from './shop-link';

export type ShopLinkProps = Omit<ComponentProps<'a'>, 'href' | 'rel' | 'target'> & { item: ShopLinkTarget };

/** The link of a wish to its shop, in a new tab. Every link to a shop goes through it, so that partner links apply. */
export const ShopLink = ({ item, children, ...props }: ShopLinkProps) => {
  const link = resolveShopLink(item, usePartnerLinksEnabled());
  if (!link) return null;

  return (
    <a {...props} href={link.href} rel={link.rel} target="_blank">
      {children}
    </a>
  );
};
