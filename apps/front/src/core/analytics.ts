import type { RouterHistory } from '@tanstack/react-router';

import { afterPageLoad } from './after-page-load';
import { isMeasurementRefused } from './usage/measurement-choice';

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

/** Read by the tag before each request: it stays silent until the next load. */
export function silenceAnalytics(): void {
  Object.assign(window, { [`ga-disable-${MEASUREMENT_ID}`]: true });
}

/**
 * Google Analytics, never told about an address that holds a secret: it records the full address of the pages, and of
 * the page before. So the tag is not loaded on such a page, and once one is opened it stays silent until the next load.
 */
export function startAnalytics(history: Pick<RouterHistory, 'subscribe'>): void {
  if (isMeasurementRefused() || holdsSecret(window.location.href)) return;

  const unsubscribe = history.subscribe(({ location }) => {
    if (!holdsSecret(location.href)) return;
    giveUp();
    silenceAnalytics();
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

  const giveUp = afterPageLoad(loadTag);
}

function loadTag() {
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.appendChild(script);
}
