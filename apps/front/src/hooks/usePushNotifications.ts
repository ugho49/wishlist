import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { match } from 'ts-pattern';

import {
  fetchGql,
  RegisterPushSubscriptionDocument,
  type RegisterPushSubscriptionMutation,
  type RegisterPushSubscriptionMutationVariables,
  rejectionPattern,
  SendTestPushNotificationDocument,
  type SendTestPushNotificationMutation,
  type SendTestPushNotificationMutationVariables,
  UnregisterPushSubscriptionDocument,
  type UnregisterPushSubscriptionMutation,
  type UnregisterPushSubscriptionMutationVariables,
  useNotificationSettingsQuery,
} from '../gql';
import {
  getPushRegistration,
  getPushSubscription,
  isPushSupported,
  isSubscribedWithOtherKey,
  type PushStatus,
  type PushSubscriptionInput,
  resolvePushStatus,
  toPushSubscriptionInput,
  vapidKeyToBytes,
} from '../pwa/push-notifications';
import { isIosDevice, isStandaloneDisplay } from '../pwa/pwa-install';

export type EnablePushOutcome = 'enabled' | 'denied' | 'dismissed';

const NOTIFICATION_SETTINGS_QUERY_KEY = ['NotificationSettings'];
const UNREGISTER_TIMEOUT_IN_MS = 2000;

// The status is shared by every component of the page (mobile prompt, profile tab)
let currentStatus: PushStatus = 'loading';
const listeners = new Set<() => void>();
// The endpoint already sent to the API during this page load
let syncedEndpoint: string | undefined;

function setStatus(status: PushStatus): void {
  if (status === currentStatus) return;
  currentStatus = status;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getStatus = () => currentStatus;

function isStandalone(): boolean {
  const displayModeMatches = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  return isStandaloneDisplay(displayModeMatches, (navigator as Navigator & { standalone?: boolean }).standalone);
}

async function registerSubscription(input: PushSubscriptionInput): Promise<void> {
  const res = await fetchGql<RegisterPushSubscriptionMutation, RegisterPushSubscriptionMutationVariables>(
    RegisterPushSubscriptionDocument,
    { input },
  )();

  match(res.registerPushSubscription)
    .with({ __typename: 'VoidOutput' }, () => undefined)
    .with(rejectionPattern, rejection => {
      throw new Error(rejection.__typename);
    })
    .exhaustive();
}

/** Reads the status of this device and sends its subscription to the API once per page load. */
async function refreshStatus(publicKey: string | null | undefined): Promise<void> {
  const supported = isPushSupported();
  let subscription = supported && publicKey ? await getPushSubscription() : undefined;

  if (subscription && publicKey && isSubscribedWithOtherKey(subscription, publicKey)) {
    // Made with former VAPID keys: nothing reaches it anymore
    await subscription.unsubscribe().catch(() => undefined);
    subscription = undefined;
  }

  const status = resolvePushStatus({
    configured: Boolean(publicKey),
    supported,
    ios: isIosDevice(navigator.userAgent, navigator.maxTouchPoints, navigator.platform),
    standalone: isStandalone(),
    permission: supported ? Notification.permission : 'default',
    subscribed: subscription !== undefined,
  });

  // Sent again on every visit: the API may have dropped it (expired, another account signed in meanwhile)
  const input = subscription ? toPushSubscriptionInput(subscription) : undefined;
  if (status === 'on' && input && syncedEndpoint !== input.endpoint) {
    syncedEndpoint = input.endpoint;
    await registerSubscription(input).catch(() => {
      syncedEndpoint = undefined;
    });
  }

  setStatus(status);
}

/**
 * Forgets this device on logout, before the tokens are dropped: the next account using this browser
 * does not receive the notifications of the previous one.
 */
export async function forgetPushSubscription(): Promise<void> {
  const subscription = await getPushSubscription().catch(() => undefined);
  if (!subscription) return;

  const unregister = fetchGql<UnregisterPushSubscriptionMutation, UnregisterPushSubscriptionMutationVariables>(
    UnregisterPushSubscriptionDocument,
    { input: { endpoint: subscription.endpoint } },
  )();
  const timeout = new Promise<void>(resolve => {
    setTimeout(resolve, UNREGISTER_TIMEOUT_IN_MS);
  });
  await Promise.race([unregister, timeout]).catch(() => undefined);
  await subscription.unsubscribe().catch(() => undefined);

  syncedEndpoint = undefined;
  setStatus('loading');
}

export function usePushNotifications() {
  const queryClient = useQueryClient();
  const status = useSyncExternalStore(subscribe, getStatus, getStatus);
  const [busy, setBusy] = useState(false);
  const { data, isSuccess } = useNotificationSettingsQuery(undefined, {
    select: d => d.notificationSettings,
  });
  const settings = data?.__typename === 'NotificationSettings' ? data : undefined;
  const publicKey = settings?.pushPublicKey;

  useEffect(() => {
    if (isSuccess) void refreshStatus(publicKey);
  }, [isSuccess, publicKey]);

  const refreshDeviceCount = useCallback(
    () => queryClient.invalidateQueries({ queryKey: NOTIFICATION_SETTINGS_QUERY_KEY }),
    [queryClient],
  );

  const sendTest = useCallback(async (): Promise<void> => {
    const subscription = await getPushSubscription();
    if (!subscription) throw new Error('No push subscription on this device');

    const res = await fetchGql<SendTestPushNotificationMutation, SendTestPushNotificationMutationVariables>(
      SendTestPushNotificationDocument,
      { input: { endpoint: subscription.endpoint } },
    )();

    match(res.sendTestPushNotification)
      .with({ __typename: 'VoidOutput' }, () => undefined)
      .with(rejectionPattern, rejection => {
        throw new Error(rejection.__typename);
      })
      .exhaustive();
  }, []);

  /** Must run right from a tap: Safari only asks for the permission on a user gesture. */
  const enable = useCallback(async (): Promise<EnablePushOutcome> => {
    if (!publicKey) throw new Error('Push is not configured');

    setBusy(true);
    try {
      const permission = await Notification.requestPermission();

      if (permission !== 'granted') {
        setStatus(permission === 'denied' ? 'denied' : 'off');
        return permission === 'denied' ? 'denied' : 'dismissed';
      }

      const registration = await getPushRegistration();
      if (!registration) throw new Error('No service worker');

      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: vapidKeyToBytes(publicKey),
        }));
      const input = toPushSubscriptionInput(subscription);
      if (!input) throw new Error('Incomplete push subscription');

      await registerSubscription(input);
      syncedEndpoint = input.endpoint;
      setStatus('on');
      void refreshDeviceCount();
      // A first notification right away: the user sees it works on this device
      void sendTest().catch(() => undefined);

      return 'enabled';
    } finally {
      setBusy(false);
    }
  }, [publicKey, refreshDeviceCount, sendTest]);

  const disable = useCallback(async (): Promise<void> => {
    setBusy(true);
    try {
      const subscription = await getPushSubscription();

      if (subscription) {
        await fetchGql<UnregisterPushSubscriptionMutation, UnregisterPushSubscriptionMutationVariables>(
          UnregisterPushSubscriptionDocument,
          { input: { endpoint: subscription.endpoint } },
        )();
        await subscription.unsubscribe();
      }

      syncedEndpoint = undefined;
      setStatus('off');
      void refreshDeviceCount();
    } finally {
      setBusy(false);
    }
  }, [refreshDeviceCount]);

  return {
    status,
    busy,
    settings,
    enable,
    disable,
    sendTest,
  };
}
