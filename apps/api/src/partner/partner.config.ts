import { Config, Env } from '@znight/config';

/**
 * Partner (affiliate) links, the way Wishlist is funded. Each program is off until it is configured: with nothing set,
 * no link changes and the app says nothing about partners.
 */
@Config()
export class PartnerConfig {
  /** Amazon Associates tags, one per marketplace: `amazon.fr=wishlist-21,amazon.de=wishlist0c-21`. */
  @Env('PARTNER_AMAZON_TAGS') amazonTags?: string;
  /** Awin publisher id (`awinaffid`), one account for all the shops of the network. */
  @Env('PARTNER_AWIN_PUBLISHER_ID') awinPublisherId?: string;
  /** Awin shops that accepted us, with their advertiser id (`awinmid`): `shop.com=1234,other-shop.fr=5678`. */
  @Env('PARTNER_AWIN_SHOPS') awinShops?: string;
  /** Page where people can leave a tip (Ko-fi, Buy Me a Coffee…). Unset, the app does not mention tips. */
  @Env('SUPPORT_TIP_URL') tipUrl?: string;
}
