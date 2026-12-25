import { INPUT_LIMITS } from '@wishlist/common';
import z from 'zod';

/** An address of the web: no `javascript:`, `data:` or `file:`, which a browser would run or read. */
export const WebUrlSchema = z.url({ protocol: /^https?$/ }).max(INPUT_LIMITS.url);

/** The address of a picture shown by the app, which only loads https: an old `http` address is upgraded. */
export const PictureUrlSchema = WebUrlSchema.transform(url => url.replace(/^http:/i, 'https:')).pipe(
  z.string().max(INPUT_LIMITS.url),
);
