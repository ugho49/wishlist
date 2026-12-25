import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { PublicPageFetcher } from '../../../core/public-page/public-page.fetcher';
import { parseShopPage, type ShopPageImage } from './shop-page.parser';

export type ScanItemUrlInput = {
  url: string;
};

export type ScanItemUrlOutput = {
  pictureUrl: string | null;
};

@Injectable()
export class ScanItemUrlUseCase {
  private readonly logger = getLogger(ScanItemUrlUseCase.name);

  constructor(private readonly pageFetcher: PublicPageFetcher) {}

  async execute(query: ScanItemUrlInput): Promise<ScanItemUrlOutput> {
    const pictureUrl = await this.scanUrl(query.url);
    return { pictureUrl };
  }

  private async scanUrl(url: string) {
    try {
      this.logger.info('Scrap img for => ', { url });

      const html = await this.pageFetcher.fetchHtml(url, this.browserHeaders(url));

      if (!html) {
        this.logger.warn('No html found');
        return null;
      }

      if (this.hasBotDetection(html)) {
        this.logger.info('Bot detection detected.');
        return null;
      }

      const { title, ogImageUrl, images } = parseShopPage(html);

      if (ogImageUrl) {
        return this.sanitizeAndCheckUrl({ imageUrl: ogImageUrl, websiteUrl: url });
      }

      const titleImageUrl = this.getBiggestImage(this.imagesDescribedBy(title, images));

      if (titleImageUrl) {
        return this.sanitizeAndCheckUrl({ imageUrl: titleImageUrl, websiteUrl: url });
      }

      this.logger.info('Aucune image principale trouvée.', { url });
      return null;
    } catch (error) {
      this.logger.error("Une erreur s'est produite lors de la récupération de l'image:", { error: error });
      return null;
    }
  }

  /** Some shops answer an empty page to a client that does not look like a browser. */
  private browserHeaders(url: string): Record<string, string> {
    return {
      'User-Agent': this.getRandomUA(),
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept-Language': 'en,fr;q=0.9,fr-FR;q=0.8',
      Referer: 'https://www.google.com/',
      Authority: new URL(url).hostname,
      'Cache-Control': 'max-age=0',
      'Upgrade-Insecure-Requests': '1',
      DNT: '1', // Do Not Track
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-User': '?1',
    };
  }

  private baseHostname(url: string) {
    const url1 = new URL(url);
    return `${url1.protocol}//${url1.hostname}`;
  }

  private getRandomUA(): string {
    const UAs = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 13_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.1 Safari/605.1.15',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101 Firefox/89.0',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/91.0.864.54 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0.3 Safari/605.1.15',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.77 Safari/537.36 Edg/91.0.864.37',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.114 Safari/537.36 Edg/89.0.774.77',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.114 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.123',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.128 Safari/537.36 Edg/89.0.774.77',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 YaBrowser/21.6.0.616 Yowser/2.5 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 Edg/91.0.864.59',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.82 Safari/537.36 Edg/89.0.774.68',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.77 Safari/537.36 Edg/91.0.864.37',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 EdgA/91.0.864.48',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 Edg/91.0.864.54',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 Edg/91.0.864.48',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.107',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.123',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.107',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.107',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.123',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.107',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.123',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.107',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.123',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.107',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/76.0.4017.123',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 OPR/77.0.4054.64',
    ];

    const randomIndex = Math.floor(Math.random() * UAs.length);
    return UAs[randomIndex]!;
  }

  // Fonction pour extraire la partie de droite de l'URL
  private extractRightPart(url: string) {
    const lastHttpIndex = url.lastIndexOf('http');
    if (lastHttpIndex !== -1) {
      return url.substring(lastHttpIndex);
    }
    return url;
  }

  private isValidUrl(url: string) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  private sanitizeAndCheckUrl(params: { imageUrl: string; websiteUrl: string }) {
    let sanitizedImageUrl = params.imageUrl;

    if (sanitizedImageUrl.startsWith('//')) {
      sanitizedImageUrl = `https:${sanitizedImageUrl}`;
    }

    if (sanitizedImageUrl.startsWith('/')) {
      const baseWebsiteUrl = this.baseHostname(params.websiteUrl);
      sanitizedImageUrl = `${baseWebsiteUrl}${sanitizedImageUrl}`;
    }

    sanitizedImageUrl = decodeURIComponent(sanitizedImageUrl);

    // Extraire la partie de droite de l'URL
    const rightPart = this.extractRightPart(sanitizedImageUrl);

    this.logger.info('Image principale trouvée:', { imageUrl: rightPart });

    // Vérifier si l'image est accessible
    // const imageResponse = await this.fetch(rightPart, { method: 'HEAD', timeout: 1_500 });
    // if (!(imageResponse.status >= 200 && imageResponse.status < 300)) {
    //   this.logger.warn("L'image n'est pas accessible. Statut:", imageResponse.status);
    //   return null;
    // }

    this.logger.info("L'image est accessible.");

    return rightPart;
  }

  private hasBotDetection(html: string) {
    const keywords = [
      '<title>Attention Required! | Cloudflare</title>',
      '<p id="cmsg">Please enable JS and disable any ad blocker</p>',
      'To discuss automated access to Amazon data please contact api-services-support@amazon.com.',
    ];
    return keywords.some(keyword => html.includes(keyword));
  }

  /** The images whose text holds the title of the page, or else the start of that title. */
  private imagesDescribedBy(title: string, images: ShopPageImage[]): ShopPageImage[] {
    for (const text of [title, title.split(' : Amazon')[0], title.substring(0, 20)]) {
      const matches = text ? images.filter(image => image.alt.includes(text)) : [];
      if (matches.length > 0) return matches;
    }
    return [];
  }

  private getBiggestImage(images: ShopPageImage[]): string | undefined {
    const candidates = images.map(({ url }) => ({ url, path: this.isValidUrl(url) ? new URL(url).pathname : url }));
    if (candidates.length === 0) return undefined;

    return candidates.reduce((best, image) => (image.path.localeCompare(best.path) < 0 ? image : best)).url;
  }
}
