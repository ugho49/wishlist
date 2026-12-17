/**
 * The push service a browser subscribed through. Each browser family has its own, so the host of the
 * endpoint tells which kind of browser receives the notifications, without storing its user agent.
 */
export enum PushService {
  /** Safari on Mac, and the app added to the home screen on iPhone and iPad */
  APPLE = 'apple',
  /** Chrome, Android and the other Chromium browsers */
  GOOGLE = 'google',
  /** Firefox */
  MOZILLA = 'mozilla',
  /** Edge on Windows */
  MICROSOFT = 'microsoft',
  OTHER = 'other',
}

/** Host (or parent domain) of each push service's endpoints. */
const PUSH_SERVICE_DOMAINS: readonly [domain: string, service: PushService][] = [
  ['push.apple.com', PushService.APPLE],
  ['fcm.googleapis.com', PushService.GOOGLE],
  ['android.googleapis.com', PushService.GOOGLE],
  ['push.services.mozilla.com', PushService.MOZILLA],
  ['notify.windows.com', PushService.MICROSOFT],
];

export function pushServiceOf(endpoint: string): PushService {
  let host: string;
  try {
    host = new URL(endpoint).hostname.toLowerCase();
  } catch {
    return PushService.OTHER;
  }

  const match = PUSH_SERVICE_DOMAINS.find(([domain]) => host === domain || host.endsWith(`.${domain}`));
  return match ? match[1] : PushService.OTHER;
}
