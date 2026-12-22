import { Injectable } from '@znight/core';

import { PartnerConfig } from './partner.config';

const AWIN_DEEP_LINK_URL = 'https://www.awin1.com/cread.php';

export type PartnerLink = {
  url: string;
  /**
   * The link goes through a network that drops a cookie to attribute the purchase. French law wants the visitor's prior
   * consent for it: without it, open the original url.
   */
  needsConsent: boolean;
};

/**
 * Turns the link of a wish into its partner version. The stored url never changes: the partner link is computed when
 * an item is read, and carries nothing about the user or the item.
 */
@Injectable()
export class PartnerLinks {
  private readonly amazonTags: ReadonlyMap<string, string>;
  private readonly awinShops: ReadonlyMap<string, string>;
  private readonly awinPublisherId: string | undefined;
  readonly tipUrl: string | undefined;

  constructor(config: PartnerConfig) {
    this.amazonTags = parseByDomain('PARTNER_AMAZON_TAGS', config.amazonTags);
    this.awinShops = parseByDomain('PARTNER_AWIN_SHOPS', config.awinShops);
    this.awinPublisherId = config.awinPublisherId?.trim() || undefined;
    this.tipUrl = parseTipUrl(config.tipUrl);

    if (this.awinShops.size > 0 && !this.awinPublisherId) {
      throw new Error('PARTNER_AWIN_SHOPS needs PARTNER_AWIN_PUBLISHER_ID');
    }
  }

  get hasAmazon(): boolean {
    return this.amazonTags.size > 0;
  }

  /** Domains of the shops whose partner links need the visitor's consent. */
  get networkShops(): string[] {
    return [...this.awinShops.keys()];
  }

  /** The partner version of a shop link, or undefined when the shop has no program (or the link is not a web page). */
  toPartnerLink(url: string | null | undefined): PartnerLink | undefined {
    const shopUrl = parseWebUrl(url);
    if (!shopUrl) return undefined;

    const amazonTag = findByHost(this.amazonTags, shopUrl.hostname);
    if (amazonTag) {
      // Amazon forbids going through a redirect: the tag goes on the link itself
      shopUrl.searchParams.set('tag', amazonTag);
      return { url: shopUrl.toString(), needsConsent: false };
    }

    const awinShopId = findByHost(this.awinShops, shopUrl.hostname);
    if (awinShopId && this.awinPublisherId) {
      const deepLink = new URL(AWIN_DEEP_LINK_URL);
      deepLink.searchParams.set('awinmid', awinShopId);
      deepLink.searchParams.set('awinaffid', this.awinPublisherId);
      // The visitor accepted Awin's cookie: the app only opens this link in that case
      deepLink.searchParams.set('cons', '1');
      deepLink.searchParams.set('ued', shopUrl.toString());
      return { url: deepLink.toString(), needsConsent: true };
    }

    return undefined;
  }
}

function parseByDomain(name: string, value: string | undefined): Map<string, string> {
  const entries = (value ?? '')
    .split(',')
    .map(entry => entry.trim())
    .filter(Boolean)
    .map((entry): [string, string] => {
      const [domain, id, ...rest] = entry.split('=').map(part => part.trim());
      if (!domain || !id || rest.length > 0) throw new Error(`${name}: expected "domain=id", got "${entry}"`);
      return [domain.toLowerCase().replace(/^www\./, ''), id];
    });

  return new Map(entries);
}

function parseTipUrl(value: string | undefined): string | undefined {
  if (!value?.trim()) return undefined;

  const url = parseWebUrl(value.trim());
  if (!url) throw new Error('SUPPORT_TIP_URL must be an http(s) URL');
  return url.toString();
}

function parseWebUrl(url: string | null | undefined): URL | undefined {
  if (!url || !URL.canParse(url)) return undefined;

  const parsed = new URL(url);
  return ['http:', 'https:'].includes(parsed.protocol) ? parsed : undefined;
}

/** Matches the domain and its subdomains (`www.`, `m.`), never a lookalike such as `notamazon.fr`. */
function findByHost(byDomain: ReadonlyMap<string, string>, host: string): string | undefined {
  for (const [domain, id] of byDomain) {
    if (host === domain || host.endsWith(`.${domain}`)) return id;
  }
  return undefined;
}
