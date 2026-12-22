import { Injectable } from '@znight/core';

import { PartnerConfig } from './partner.config';

/**
 * Turns the link of a wish into its partner version. The stored url never changes: the partner link is computed when
 * an item is read, and carries nothing about the user or the item.
 */
@Injectable()
export class PartnerLinks {
  private readonly amazonTags: ReadonlyMap<string, string>;
  readonly tipUrl: string | undefined;

  constructor(config: PartnerConfig) {
    this.amazonTags = parseByDomain('PARTNER_AMAZON_TAGS', config.amazonTags);
    this.tipUrl = parseTipUrl(config.tipUrl);
  }

  get isActive(): boolean {
    return this.amazonTags.size > 0;
  }

  /** The partner version of a shop link, or undefined when the shop has no program (or the link is not a web page). */
  toPartnerUrl(url: string | null | undefined): string | undefined {
    const shopUrl = parseWebUrl(url);
    if (!shopUrl) return undefined;

    const amazonTag = findByHost(this.amazonTags, shopUrl.hostname);
    if (!amazonTag) return undefined;

    // Amazon forbids going through a redirect: the tag goes on the link itself
    shopUrl.searchParams.set('tag', amazonTag);
    return shopUrl.toString();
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
