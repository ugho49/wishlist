import { Parser } from 'htmlparser2';

/** Far deeper than a real page. The cost of a closing tag grows with the depth. */
const MAX_DEPTH = 500;
const MAX_TITLE_LENGTH = 300;
const OG_IMAGE = 'og:image';

export type ShopPageImage = { alt: string; url: string };

export type ShopPage = {
  title: string;
  /** The picture the shop declares for the previews of the page. The images are not read past it. */
  ogImageUrl?: string;
  images: ShopPageImage[];
};

/**
 * Reads what tells the picture of a shop page. The page is read tag by tag, without building a tree, so
 * that the cost stays proportional to its size. Past {@link MAX_DEPTH}, it gives what was found so far.
 */
export function parseShopPage(html: string): ShopPage {
  const page: ShopPage = { title: '', images: [] };
  let titleState: 'before' | 'inside' | 'after' = 'before';
  let depth = 0;

  const parser = new Parser({
    onopentag(name, attributes) {
      depth++;

      if (name === 'title' && titleState === 'before') titleState = 'inside';

      if (attributes['property'] === OG_IMAGE || attributes['name'] === OG_IMAGE) {
        page.ogImageUrl = attributes['content'] || attributes['src'];
      }

      if (name === 'img') {
        const url = attributes['data-src'] || attributes['src'];
        if (url && attributes['alt']) page.images.push({ alt: attributes['alt'], url });
      }

      if (page.ogImageUrl || depth > MAX_DEPTH) parser.pause();
    },
    ontext(text) {
      if (titleState === 'inside' && page.title.length < MAX_TITLE_LENGTH) page.title += text;
    },
    onclosetag(name) {
      depth--;
      if (name === 'title' && titleState === 'inside') titleState = 'after';
    },
  });

  parser.write(html);
  parser.end();

  page.title = page.title.trim().slice(0, MAX_TITLE_LENGTH);
  return page;
}
