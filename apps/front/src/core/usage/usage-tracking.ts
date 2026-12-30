import type { QueryClient } from '@tanstack/react-query';
import type { AnyRouter } from '@tanstack/react-router';
import type { store as appStore } from '../store';
import type { UsagePerson } from './posthog';

import { environment } from '../../environment';
import { getPwaInstallSnapshot } from '../../pwa/pwa-install';
import { afterPageLoad } from '../after-page-load';
import { isMeasurementRefused } from './measurement-choice';
import { mutationEvent, refusedEvent, shopOf, type UsageEvent, type UsageProperties } from './mutation-events';
import { createEventCleaner } from './usage-privacy';

type TimedEvent = { name: string; properties: UsageProperties; timestamp: Date };

type TrackedApp = {
  router: Pick<AnyRouter, 'getMatchedRoutes' | 'subscribe'>;
  queryClient: QueryClient;
  store: Pick<typeof appStore, 'getState' | 'subscribe'>;
};

/** Undefined while nothing is measured: `trackUsage` then does nothing. */
let send: ((event: TimedEvent) => void) | undefined;

const currentPage = (): UsageProperties => ({
  $current_url: window.location.href,
  $pathname: window.location.pathname,
});

/**
 * Measures that something was done. The mutations are measured by themselves (`mutation-events.ts`), and the pages
 * too: this is for the rest. Never pass a title, a name, an email or a text that somebody typed.
 */
export function trackUsage(name: string, properties: UsageProperties = {}): void {
  // The page and the hour of the action: the SDK may only be there later
  send?.({ name, properties: { ...currentPage(), ...properties }, timestamp: new Date() });
}

/** `/lists/$token` for `/lists/abc`: tells which page it is, not whose. */
const toPageModel = (router: TrackedApp['router']) => (pathname: string) => {
  if (pathname.startsWith('/assets/')) return pathname;
  const route = router.getMatchedRoutes(pathname)[2];
  return route ? route.fullPath.replace(/(.)\/$/, '$1') : '/404';
};

/**
 * PostHog: how the app is used, without a cookie or anything else kept on the device, and without a name or an email.
 * Somebody signed in is only the id of their account; a visitor is somebody new at each visit.
 *
 * Off without `VITE_POSTHOG_PROJECT_TOKEN`, and for who refused on the privacy page.
 */
export function startUsageTracking({ router, queryClient, store }: TrackedApp): void {
  const { posthogToken: token, posthogHost: host } = environment;
  if (!token || !host || isMeasurementRefused()) return;

  const waiting: TimedEvent[] = [];
  send = event => {
    waiting.push(event);
  };

  trackPages(router);
  trackMutations(queryClient);
  trackOutgoingLinks();
  window.addEventListener('appinstalled', () => trackUsage('app_installed'));

  const person = (): UsagePerson | undefined => store.getState().auth.user;
  const cleanEvent = createEventCleaner(toPageModel(router));

  const open = async () => {
    const { openPosthog } = await import('./posthog');
    const posthog = openPosthog({
      token,
      host,
      person: person(),
      beforeSend: event => (event && !isMeasurementRefused() ? cleanEvent(event) : null),
    });

    let current = person();
    const register = () =>
      posthog.register({ is_admin: current?.isAdmin ?? false, is_app_installed: getPwaInstallSnapshot().installed });
    register();

    send = ({ name, properties, timestamp }) => posthog.capture(name, properties, { timestamp });
    for (const event of waiting) send(event);

    store.subscribe(() => {
      const next = person();
      if (next?.id === current?.id) return;
      // Another account on the same browser is somebody else
      if (current) posthog.reset();
      current = next;
      if (next) posthog.identify(next.id);
      register();
    });
  };

  afterPageLoad(() => {
    open().catch(() => {
      // No network, or a blocker: the app works the same without it
      send = undefined;
    });
  });
}

function trackPages(router: TrackedApp['router']) {
  router.subscribe('onResolved', ({ pathChanged }) => {
    if (pathChanged) trackUsage('$pageview');
  });
}

function trackMutations(queryClient: QueryClient) {
  queryClient.getMutationCache().subscribe(event => {
    if (event.type !== 'updated') return;
    const name = event.mutation.options.mutationKey?.[0];
    if (typeof name !== 'string') return;

    const { action, mutation } = event;
    let usage: UsageEvent | undefined;
    if (action.type === 'success') usage = mutationEvent(name, mutation.state.variables, action.data);
    if (action.type === 'error') usage = refusedEvent(name, 'NoAnswer');
    if (usage) trackUsage(usage.name, usage.properties);
  });
}

/** The links to the shops: which ones, and how often. */
function trackOutgoingLinks() {
  document.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || !link.protocol.startsWith('http')) return;
    if (link.origin !== window.location.origin) trackUsage('outgoing_link_opened', { shop: shopOf(link.href) });
  });
}
