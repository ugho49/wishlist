import { environment } from '../../environment';

/**
 * The same page with our partner tag, for a link to amazon.fr. Undefined for the other shops, or while no tag is set.
 * Amazon wants the tag on the link itself: it pays nothing through a redirect.
 */
export const partnerUrl = (url: string): string | undefined => {
  const tag = environment.amazonPartnerTag;
  if (!tag || !URL.canParse(url)) return undefined;

  const shopUrl = new URL(url);
  const isAmazon = shopUrl.hostname === 'amazon.fr' || shopUrl.hostname.endsWith('.amazon.fr');
  if (!isAmazon || !['http:', 'https:'].includes(shopUrl.protocol)) return undefined;

  shopUrl.searchParams.set('tag', tag);
  return shopUrl.toString();
};
