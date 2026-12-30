import { MutationObserver, QueryClient } from '@tanstack/react-query';

import { environment } from '../../environment';
import { storeMeasurementChoice } from './measurement-choice';
import { openPosthog, type UsagePerson } from './posthog';
import { startUsageTracking, trackUsage } from './usage-tracking';

vi.mock('./posthog', () => ({ openPosthog: vi.fn() }));

const LEA: UsagePerson = { id: 'lea', isAdmin: false };
const TOM: UsagePerson = { id: 'tom', isAdmin: true };

const posthog = { capture: vi.fn(), register: vi.fn(), identify: vi.fn(), reset: vi.fn() };
const captured = () => posthog.capture.mock.calls.map(([name]) => name);

function startApp(signedIn?: UsagePerson) {
  let user = signedIn;
  const storeListeners: (() => void)[] = [];
  const queryClient = new QueryClient();
  let resolvePage: (event: { pathChanged: boolean }) => void = () => undefined;
  const signIn = (next?: UsagePerson) => {
    user = next;
    for (const listener of storeListeners) listener();
  };

  startUsageTracking({
    queryClient,
    router: {
      getMatchedRoutes: (pathname: string) =>
        ['', '', ...(pathname === '/lists/abc' ? [{ fullPath: '/lists/$token/' }] : [])] as never,
      subscribe: (_, listener) => {
        resolvePage = listener as unknown as typeof resolvePage;
        return () => undefined;
      },
    },
    store: {
      getState: () => ({ auth: { user } }) as never,
      subscribe: listener => {
        storeListeners.push(listener);
        return () => undefined;
      },
    },
  });

  return { queryClient, signIn, openPage: (pathChanged = true) => resolvePage({ pathChanged }) };
}

/** The page is loaded for two seconds: the SDK comes. */
const waitForSdk = () => vi.advanceTimersByTimeAsync(2000);

describe('startUsageTracking', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z') });
    vi.mocked(openPosthog).mockReturnValue(posthog as never);
    Object.assign(environment, { posthogToken: 'phc_test', posthogHost: 'https://p.test' });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    storeMeasurementChoice(true);
    window.history.replaceState(null, '', '/');
  });

  it('should send nothing without a token', async () => {
    Object.assign(environment, { posthogToken: '' });
    startApp().openPage();
    await waitForSdk();

    expect(openPosthog).not.toHaveBeenCalled();
  });

  it('should send nothing for who refused', async () => {
    storeMeasurementChoice(false);
    startApp().openPage();
    await waitForSdk();

    expect(openPosthog).not.toHaveBeenCalled();
  });

  it('should keep what happens before the SDK comes, with its page and its hour', async () => {
    window.history.replaceState(null, '', '/lists/abc');
    const { openPage } = startApp();
    openPage();
    vi.advanceTimersByTime(500);
    trackUsage('link_shared', { method: 'copy' });
    window.history.replaceState(null, '', '/login');
    await waitForSdk();

    const page = { $current_url: `${window.location.origin}/lists/abc`, $pathname: '/lists/abc' };
    expect(posthog.capture.mock.calls).toEqual([
      ['$pageview', page, { timestamp: new Date('2026-12-30T10:00:00Z') }],
      ['link_shared', { ...page, method: 'copy' }, { timestamp: new Date('2026-12-30T10:00:00.500Z') }],
    ]);
  });

  it('should not count a new filter or a new tab as a page', async () => {
    const { openPage } = startApp();
    await waitForSdk();
    openPage(false);

    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it('should clean what the SDK sends, and stop it as soon as somebody refuses', async () => {
    startApp();
    await waitForSdk();
    const beforeSend = vi.mocked(openPosthog).mock.calls[0]?.[0].beforeSend;
    const event = { uuid: '1', event: '$pageview', properties: { $pathname: '/lists/abc' } };

    expect(beforeSend?.(event)?.properties).toEqual({ $pathname: '/lists/$token' });
    expect(beforeSend?.({ ...event, properties: { $pathname: '/nowhere' } })?.properties).toEqual({
      $pathname: '/404',
    });

    storeMeasurementChoice(false);
    expect(beforeSend?.(event)).toBeNull();
  });

  it('should follow who is signed in, and never mix two accounts', async () => {
    const { signIn } = startApp(LEA);
    await waitForSdk();
    expect(vi.mocked(openPosthog).mock.calls[0]?.[0].person).toBe(LEA);

    signIn({ ...LEA });
    expect(posthog.reset).not.toHaveBeenCalled();

    signIn(undefined);
    expect(posthog.reset).toHaveBeenCalledTimes(1);
    expect(posthog.identify).not.toHaveBeenCalled();

    signIn(TOM);
    expect(posthog.reset).toHaveBeenCalledTimes(1);
    expect(posthog.identify).toHaveBeenCalledWith('tom');
    expect(posthog.register).toHaveBeenLastCalledWith({ is_admin: true, is_app_installed: false });
  });

  it('should measure the mutations by themselves, with what the API refused', async () => {
    const { queryClient } = startApp();
    await waitForSdk();
    const run = (name: string, mutationFn: () => Promise<unknown>) =>
      new MutationObserver(queryClient, { mutationKey: [name], mutationFn }).mutate().catch(() => undefined);

    await run('DeleteItem', async () => ({ deleteItem: { __typename: 'VoidOutput' } }));
    await run('DeleteItem', async () => ({ deleteItem: { __typename: 'ForbiddenRejection' } }));
    await run('DeleteItem', () => Promise.reject(new Error('offline')));

    expect(posthog.capture.mock.calls.map(([name, { action, reason }]) => [name, action, reason])).toEqual([
      ['item_deleted', undefined, undefined],
      ['action_refused', 'DeleteItem', 'ForbiddenRejection'],
      ['action_refused', 'DeleteItem', 'NoAnswer'],
    ]);
  });

  it('should measure the links to the shops, by their domain, and not those of the app', async () => {
    startApp();
    await waitForSdk();
    const follow = (href: string) => {
      const link = Object.assign(document.createElement('a'), { href, innerHTML: '<span>Voir</span>' });
      link.addEventListener('click', event => event.preventDefault());
      document.body.append(link);
      link.querySelector('span')?.click();
      link.remove();
    };

    follow('https://www.fnac.com/a12/livre?tag=1');
    follow(`${window.location.origin}/login`);
    follow('mailto:lea@test.fr');

    // The apps started by the other tests listen too
    const opened = posthog.capture.mock.calls.filter(([name]) => name === 'outgoing_link_opened');
    expect(new Set(opened.map(([, { shop }]) => shop))).toEqual(new Set(['fnac.com']));
  });

  it('should let the app work when the SDK is blocked', async () => {
    vi.mocked(openPosthog).mockImplementation(() => {
      throw new Error('blocked');
    });
    startApp().openPage();
    await waitForSdk();
    trackUsage('link_shared');

    expect(captured()).toEqual([]);
  });
});
