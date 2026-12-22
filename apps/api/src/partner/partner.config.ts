import { Config, Env } from '@znight/config';

/**
 * Partner (affiliate) links, the way Wishlist is funded. Off until it is configured: with nothing set, no link changes
 * and the app says nothing about partners.
 *
 * Amazon only, on purpose: its tag is part of the link. The networks that go through their own redirect (Awin,
 * Skimlinks...) drop a cookie on the way, which needs the visitor's prior consent in France.
 */
@Config()
export class PartnerConfig {
  /** Amazon Associates tags, one per marketplace: `amazon.fr=wishlist-21,amazon.de=wishlist0c-21`. */
  @Env('PARTNER_AMAZON_TAGS') amazonTags?: string;
  /** Page where people can leave a tip (Ko-fi, Buy Me a Coffee…). Unset, the app does not mention tips. */
  @Env('SUPPORT_TIP_URL') tipUrl?: string;
}
