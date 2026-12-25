import type { RouterHistory } from '@tanstack/react-router';

const MEASUREMENT_ID = 'G-F80Q6QS9RW';

/** Pages whose address is enough to act: reset a password, see a draw, join a Secret Santa, stop some emails… */
const SECRET_PATHS = [
  /^\/secret-santas\/(join|draw)\/./,
  /^\/lists\/(?!new$)./,
  /^\/stop-emails\/./,
  /^\/forgot-password\/renew/,
  /^\/(confirm|refuse)-email-change/,
];

/** Also true when the secret address is only the page to come back to, after `/login` or `/register`. */
export function holdsSecret(href: string): boolean {
  const { pathname, searchParams } = new URL(href, window.location.origin);
  if (SECRET_PATHS.some(path => path.test(pathname))) return true;

  // Without the code, it is a step of every sign-up
  if (pathname === '/verify-email' && searchParams.has('code')) return true;

  const redirectUrl = searchParams.get('redirectUrl');
  return redirectUrl ? holdsSecret(redirectUrl) : false;
}

/** The tag is as heavy as half the app: loaded with it, it delays the first screen on a slow connection. */
const TAG_DELAY_MS = 2000;

/**
 * Google Analytics, never told about an address that holds a secret: it records the full address of the pages, and of
 * the page before. So the tag is not loaded on such a page, and once one is opened it stays silent until the next load.
 */
export function startAnalytics(history: Pick<RouterHistory, 'subscribe'>): void {
  if (holdsSecret(window.location.href)) return;

  let tagTimer: ReturnType<typeof setTimeout> | undefined;

  const unsubscribe = history.subscribe(({ location }) => {
    if (!holdsSecret(location.href)) return;
    window.removeEventListener('load', scheduleTag);
    clearTimeout(tagTimer);
    // Read by the tag before each request
    Object.assign(window, { [`ga-disable-${MEASUREMENT_ID}`]: true });
    unsubscribe();
  });

  const dataLayer: unknown[] = [];
  Object.assign(window, { dataLayer });
  // The tag only reads `arguments` objects, not arrays
  function gtag(..._args: unknown[]) {
    // biome-ignore lint/complexity/noArguments: the format expected by the tag
    dataLayer.push(arguments);
  }
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID);

  function scheduleTag() {
    tagTimer = setTimeout(loadTag, TAG_DELAY_MS);
  }

  if (document.readyState === 'complete') scheduleTag();
  else window.addEventListener('load', scheduleTag, { once: true });
}

function loadTag() {
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.appendChild(script);
}
