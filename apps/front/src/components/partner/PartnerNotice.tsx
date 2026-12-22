import type { ShopLinkTarget } from './shop-link';

import { Link } from '@tanstack/react-router';

import { Button } from '../ui/button';
import { setPartnerCookieAccepted, usePartnerPreference } from './partner-preference';
import { resolveShopLink } from './shop-link';

/** Asked once, next to the links it is about: both answers weigh the same and nothing changes until one is given. */
const PartnerCookieRequest = () => (
  <section
    aria-label="Cookie des boutiques partenaires"
    className="flex flex-col gap-4 rounded-2xl border bg-card p-4 text-sm sm:flex-row sm:items-center sm:gap-6"
  >
    <p className="leading-relaxed">
      <span className="font-medium">Aider Wishlist à rester gratuit ?</span>{' '}
      <span className="text-muted-foreground">
        Certaines boutiques nous versent une commission si le réseau Awin peut déposer un cookie quand vous ouvrez leur
        lien. Le prix ne change pas.
      </span>
    </p>
    <div className="grid shrink-0 grid-cols-2 gap-2">
      <Button variant="outline" size="sm" onClick={() => setPartnerCookieAccepted(false)}>
        Refuser
      </Button>
      <Button variant="outline" size="sm" onClick={() => setPartnerCookieAccepted(true)}>
        Accepter
      </Button>
    </div>
  </section>
);

/** Under a list of wishes: the mention Amazon and the law ask for, only when the page shows partner links. */
export const PartnerNotice = ({ items }: { items: readonly ShopLinkTarget[] }) => {
  const preference = usePartnerPreference();
  const hasPartnerLink = items.some(item => resolveShopLink(item, preference)?.isPartner);
  const hasAmazonLink = items.some(item => item.partnerLink && !item.partnerLink.needsConsent) && preference.enabled;
  const shouldAskForCookie =
    preference.enabled &&
    preference.cookieAccepted === undefined &&
    items.some(item => item.url && item.partnerLink?.needsConsent);

  if (!hasPartnerLink && !shouldAskForCookie) return null;

  return (
    <aside className="mx-auto mt-10 flex max-w-2xl flex-col gap-6">
      {shouldAskForCookie && <PartnerCookieRequest />}
      <p className="text-balance text-center text-muted-foreground text-xs leading-relaxed">
        {hasPartnerLink && 'Certains liens de cette page sont des liens partenaires. '}
        {hasAmazonLink &&
          'En tant que Partenaire Amazon, Wishlist réalise un bénéfice sur les achats remplissant les conditions requises. '}
        <Link to="/funding" className="whitespace-nowrap underline underline-offset-2 hover:text-foreground">
          Comment Wishlist reste gratuit
        </Link>
      </p>
    </aside>
  );
};
