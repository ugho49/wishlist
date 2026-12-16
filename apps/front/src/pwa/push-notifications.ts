/**
 * Web Push on this device:
 * - unconfigured: the API has no VAPID keys, every notification goes by email;
 * - install: iPhone / iPad in the browser, push only exists for the app added to the home screen;
 * - unsupported: browser without Web Push or service worker;
 * - denied: notifications blocked in the browser or phone settings;
 * - off / on: no subscription, or an active one.
 */
export type PushStatus = 'loading' | 'unconfigured' | 'install' | 'unsupported' | 'denied' | 'off' | 'on';

export type PushStatusContext = {
  configured: boolean;
  supported: boolean;
  ios: boolean;
  standalone: boolean;
  permission: NotificationPermission;
  subscribed: boolean;
};

export type PushSubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

const SERVICE_WORKER_TIMEOUT_IN_MS = 4000;

export function resolvePushStatus(context: PushStatusContext): PushStatus {
  if (!context.configured) {
    return 'unconfigured';
  }

  if (!context.supported) {
    return context.ios && !context.standalone ? 'install' : 'unsupported';
  }

  if (context.permission === 'denied') {
    return 'denied';
  }

  return context.subscribed ? 'on' : 'off';
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  );
}

/** Base64url VAPID key → bytes: not every Safari takes the string as applicationServerKey. */
export function vapidKeyToBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), char => char.charCodeAt(0));
}

/** True when the subscription was made with another VAPID key (rotated keys): it cannot receive anything. */
export function isSubscribedWithOtherKey(subscription: PushSubscription, publicKey: string): boolean {
  const current = subscription.options?.applicationServerKey;

  if (!current) {
    return false;
  }

  const expected = vapidKeyToBytes(publicKey);
  const actual = new Uint8Array(current);
  return actual.length !== expected.length || actual.some((byte, index) => byte !== expected[index]);
}

export function toPushSubscriptionInput(subscription: PushSubscription): PushSubscriptionInput | undefined {
  const { endpoint, keys } = subscription.toJSON();

  if (!endpoint || !keys?.p256dh || !keys.auth) {
    return undefined;
  }

  return { endpoint, p256dh: keys.p256dh, auth: keys.auth };
}

/** The service worker registration, waiting for it on a first visit (it registers on page load). */
export function getPushRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  if (!isPushSupported()) {
    return Promise.resolve(undefined);
  }

  const timeout = new Promise<undefined>(resolve => {
    setTimeout(() => resolve(undefined), SERVICE_WORKER_TIMEOUT_IN_MS);
  });
  return Promise.race([navigator.serviceWorker.ready, timeout]);
}

/** The current subscription, without waiting for a service worker that is not registered yet. */
export async function getPushSubscription(): Promise<PushSubscription | undefined> {
  if (!isPushSupported()) {
    return undefined;
  }

  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? undefined;
}
