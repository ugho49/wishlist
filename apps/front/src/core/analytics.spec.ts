import { createMemoryHistory } from '@tanstack/react-router';

import { holdsSecret, startAnalytics } from './analytics';
import { storeMeasurementChoice } from './usage/measurement-choice';

const DISABLED = 'ga-disable-G-F80Q6QS9RW';
const tag = () => document.head.querySelector('script[src*="googletagmanager"]');
const isDisabled = () => (window as unknown as Record<string, unknown>)[DISABLED] === true;

describe('holdsSecret', () => {
  it.each([
    '/secret-santas/join/abc?join=true',
    '/secret-santas/draw/abc',
    '/lists/abc',
    '/stop-emails/invitations/abc',
    '/stop-emails/notifications/new_items/abc',
    '/forgot-password/renew?email=lea%40test.fr&token=abc',
    '/confirm-email-change?email=lea%40test.fr&token=abc',
    '/refuse-email-change?token=abc',
    '/verify-email?code=204817',
    '/verify-email?redirectUrl=%2Flists%2Fabc%3Freserve%3D1',
    '/register?redirectUrl=%2Fsecret-santas%2Fjoin%2Fabc%3Fjoin%3Dtrue',
  ])('should be true for %s', href => {
    expect(holdsSecret(href)).toBe(true);
  });

  it.each([
    '/',
    '/lists/new',
    '/lists/new?resume=true',
    '/secret-santas/0199b0c2',
    '/forgot-password',
    '/login?redirectUrl=%2Fevents',
    '/verify-email?redirectUrl=%2Fwelcome%3Ffrom%3Demail',
  ])('should be false for %s', href => {
    expect(holdsSecret(href)).toBe(false);
  });
});

describe('startAnalytics', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    tag()?.remove();
    storeMeasurementChoice(true);
    Object.assign(window, { [DISABLED]: undefined });
    window.history.replaceState(null, '', '/');
  });

  it('should not load the tag on a page whose address holds a secret', () => {
    window.history.replaceState(null, '', '/lists/abc');

    startAnalytics(createMemoryHistory());
    vi.runAllTimers();

    expect(tag()).toBeNull();
  });

  it('should not load the tag for who refused', () => {
    storeMeasurementChoice(false);

    startAnalytics(createMemoryHistory());
    vi.runAllTimers();

    expect(tag()).toBeNull();
  });

  it('should leave the connection to the app: the tag waits for the page, then two more seconds', () => {
    const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    startAnalytics(createMemoryHistory());
    vi.runAllTimers();
    expect(tag()).toBeNull();

    readyState.mockReturnValue('complete');
    window.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(1999);
    expect(tag()).toBeNull();

    vi.advanceTimersByTime(1);
    expect(tag()).not.toBeNull();
  });

  it.each([
    ['before the page is loaded', 'interactive'],
    ['while the tag waits', 'complete'],
  ] as const)('should never load the tag when a secret address is opened %s', (_, readyState) => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue(readyState);
    const history = createMemoryHistory();
    startAnalytics(history);

    history.push('/lists/abc');
    history.push('/events');
    window.dispatchEvent(new Event('load'));
    vi.runAllTimers();

    expect(tag()).toBeNull();
    expect(isDisabled()).toBe(true);
  });

  it('should load the tag, then silence it for good when a secret address is opened', () => {
    const history = createMemoryHistory();
    startAnalytics(history);
    vi.runAllTimers();

    history.push('/events');
    expect(tag()).not.toBeNull();
    expect(isDisabled()).toBe(false);

    history.push('/secret-santas/join/abc');
    history.push('/events');
    expect(isDisabled()).toBe(true);
  });
});
