import { createMock } from '../../../../test-utils/mocks';
import { type PublicPageFetcher } from '../../../core/public-page/public-page.fetcher';
import { ScanItemUrlUseCase } from './scan-item-url.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('ScanItemUrlUseCase', () => {
  const pageFetcher = createMock<PublicPageFetcher>();
  const url = 'https://shop.test/bikes/1';

  let useCase: ScanItemUrlUseCase;

  const scan = async (html: string) => {
    pageFetcher.fetchHtml.mockResolvedValue(html);
    const { pictureUrl } = await useCase.execute({ url });
    return pictureUrl;
  };

  beforeEach(() => {
    mock.clearAllMocks();
    useCase = new ScanItemUrlUseCase(pageFetcher);
  });

  it('should read the page like a browser', async () => {
    await scan('<html></html>');

    expect(pageFetcher.fetchHtml).toHaveBeenCalledWith(
      url,
      expect.objectContaining({ 'User-Agent': expect.stringContaining('Mozilla/5.0'), Authority: 'shop.test' }),
    );
  });

  it.each([
    ['absolute', 'https://cdn.test/bike.png', 'https://cdn.test/bike.png'],
    ['without protocol', '//cdn.test/bike.png', 'https://cdn.test/bike.png'],
    ['relative to the site', '/bike.png', 'https://shop.test/bike.png'],
  ])('should return the declared picture (%s)', async (_, content, expected) => {
    expect(await scan(`<meta property="og:image" content="${content}">`)).toBe(expected);
  });

  it.each([
    ['the title', 'Red bike', 'Red bike, side view'],
    ['the title before the name of the shop', 'Red bike : Amazon.fr', 'Red bike'],
    ['the start of the title', 'Red bike for children, 16 inches', 'Red bike for childre'],
  ])('should return the image described by %s', async (_, title, alt) => {
    const page = `<title>${title}</title><img alt="Banner" src="/banner.png"><img alt="${alt}" src="/bike.png">`;

    expect(await scan(page)).toBe('https://shop.test/bike.png');
  });

  it.each([
    ['is empty', ''],
    ['has no matching image', '<title>Red bike</title><img alt="Banner" src="/banner.png">'],
    ['has no title', '<img alt="Banner" src="/banner.png">'],
    [
      'asks to prove that the visitor is human',
      '<title>Attention Required! | Cloudflare</title><img alt="Attention Required! | Cloudflare" src="/a.png">',
    ],
  ])('should return no picture when the page %s', async (_, html) => {
    expect(await scan(html)).toBeNull();
  });

  it('should return no picture when the page cannot be read', async () => {
    pageFetcher.fetchHtml.mockRejectedValue(new Error('Host not allowed: localhost'));

    expect(await useCase.execute({ url })).toEqual({ pictureUrl: null });
  });
});
