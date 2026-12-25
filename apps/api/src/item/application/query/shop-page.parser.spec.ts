import { parseShopPage } from './shop-page.parser';
import { describe, expect, it } from 'bun:test';

describe('parseShopPage', () => {
  it.each([
    ['property', '<meta property="og:image" content="https://shop.test/a.png?w=1&amp;h=2">'],
    ['name', '<meta name="og:image" content="https://shop.test/a.png?w=1&amp;h=2">'],
    ['src', '<meta property="og:image" src="https://shop.test/a.png?w=1&amp;h=2">'],
  ])('should read the declared picture (%s)', (_, meta) => {
    expect(parseShopPage(`<html><head>${meta}</head></html>`).ogImageUrl).toBe('https://shop.test/a.png?w=1&h=2');
  });

  it('should read the title and the described images', () => {
    const page = parseShopPage(`
      <title> A "red" bike </title>
      <svg><title>Logo</title></svg>
      <img alt="A &quot;red&quot; bike" src="/small.png" data-src="/bike.png">
      <img alt="Banner" src="/banner.png">
      <img src="/no-text.png"><img alt="No source">
      <script>'<img alt="In a script" src="/script.png">'</script>
    `);

    expect(page).toEqual({
      title: 'A "red" bike',
      images: [
        { alt: 'A "red" bike', url: '/bike.png' },
        { alt: 'Banner', url: '/banner.png' },
      ],
    });
  });

  it.each([
    ['opened without end', '<div>'.repeat(600_000)],
    ['closed without being opened', '<div>'.repeat(490) + '</b>'.repeat(700_000)],
  ])('should read a page of tags %s in a bounded time', (_, body) => {
    const startedAt = performance.now();

    expect(parseShopPage(`<title>Bike</title>${body}`).title).toBe('Bike');
    expect(performance.now() - startedAt).toBeLessThan(5_000);
  });
});
