import type { CaptureResult } from 'posthog-js';

type ToPageModel = (pathname: string) => string;

/** Up to a space, a quote or the bracket that closes it in a stack trace. The SDK writes `<masked>` in some of them. */
const URLS = /https?:\/\/[^\s"'()]+/g;
const WHOLE_URL = /^https?:\/\/\S+$/;
const EMAILS = /[^\s@"'<>()]+@[^\s@"'<>()]+\.[a-z]{2,}/gi;

/** The title of a page is often the name of a list or of an event. */
const TITLES = ['title', '$title'];

/**
 * Takes out of an event what says too much, wherever the SDK put it: the addresses of the app become the model of
 * their page (`/lists/$token`), those of other sites only keep their domain, and an email never goes out.
 */
export function createEventCleaner(toPageModel: ToPageModel) {
  const cleanUrl = (url: string): string => {
    if (!URL.canParse(url)) return '';
    const { origin, pathname } = new URL(url);
    return origin === window.location.origin ? `${origin}${toPageModel(pathname)}` : origin;
  };

  const cleanText = (text: string): string => {
    if (text.startsWith('/')) return toPageModel(text.split(/[?#]/)[0] ?? '');
    if (WHOLE_URL.test(text)) return cleanUrl(text);
    return text.replace(URLS, cleanUrl).replace(EMAILS, '(email)');
  };

  const clean = (value: unknown): unknown => {
    if (typeof value === 'string') return cleanText(value);
    if (Array.isArray(value)) return value.map(clean);
    if (typeof value !== 'object' || value === null || value instanceof Date) return value;
    // The clicks of the heatmaps are sorted by address: the names of the properties hold some too
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [cleanText(key), clean(entry)]));
  };

  const cleanProperties = <T extends object | undefined>(properties: T): T => {
    if (!properties) return properties;
    const kept = Object.entries(properties).filter(([key]) => !TITLES.includes(key));
    return clean(Object.fromEntries(kept)) as T;
  };

  return (event: CaptureResult): CaptureResult => ({
    ...event,
    properties: cleanProperties(event.properties),
    $set: cleanProperties(event.$set),
    $set_once: cleanProperties(event.$set_once),
  });
}
