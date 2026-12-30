import type { ComponentProps } from 'react';

import { partnerUrl } from './shop-link';

export type ShopLinkProps = Omit<ComponentProps<'a'>, 'href' | 'rel' | 'target'> & { url: string };

/** The link of a wish to its shop, in a new tab. The page that shows it has a `PartnerNotice`. */
export const ShopLink = ({ url, children, ...props }: ShopLinkProps) => {
  const partner = partnerUrl(url);

  return (
    <a
      {...props}
      href={partner ?? url}
      target="_blank"
      // Amazon must see which site the visit comes from, so no `noreferrer`: it only gets our domain (`Referrer-Policy`)
      rel={partner ? 'noopener sponsored' : 'noopener noreferrer'}
    >
      {children}
    </a>
  );
};
