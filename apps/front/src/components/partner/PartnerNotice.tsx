import type { ShopLinkTarget } from './shop-link';

import { Link } from '@tanstack/react-router';

import { usePartnerLinksEnabled } from './partner-preference';
import { resolveShopLink } from './shop-link';

/** The mention Amazon and the law ask for, only on a page that shows a partner link. */
export const PartnerNotice = ({ items }: { items: readonly ShopLinkTarget[] }) => {
  const partnerLinksEnabled = usePartnerLinksEnabled();
  if (!items.some(item => resolveShopLink(item, partnerLinksEnabled)?.isPartner)) return null;

  return (
    <p className="mx-auto mt-10 max-w-prose text-balance text-center text-muted-foreground text-xs leading-relaxed">
      Les liens Amazon de cette page sont des liens partenaires. En tant que Partenaire Amazon, Wishlist réalise un
      bénéfice sur les achats remplissant les conditions requises.{' '}
      <Link to="/funding" className="whitespace-nowrap underline underline-offset-2 hover:text-foreground">
        En savoir plus
      </Link>
    </p>
  );
};
