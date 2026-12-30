import type { UserId } from '@wishlist/common';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { match } from 'ts-pattern';

import { OPTIONAL_QUERY } from '../core/query-client';
import { PushPromptService } from '../core/services/push-prompt.service';
import { trackUsage } from '../core/usage/usage-tracking';
import {
  fetchGql,
  type NotificationSettingsQuery,
  type PushDeviceFieldsFragment,
  RegisterPushSubscriptionDocument,
  type RegisterPushSubscriptionMutation,
  type RegisterPushSubscriptionMutationVariables,
  rejectionPattern,
  SendTestPushNotificationDocument,
  type SendTestPushNotificationMutation,
  type SendTestPushNotificationMutationVariables,
  SyncPushSubscriptionDocument,
  type SyncPushSubscriptionMutation,
  type SyncPushSubscriptionMutationVariables,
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
import { useCurrentUserId } from './useCurrentUserId';

export type EnablePushOutcome = 'enabled' | 'denied' | 'dismissed';

const NOTIFICATION_SETTINGS_QUERY_KEY = [useNotificationSettingsQuery.rootKey];
const UNREGISTER_TIMEOUT_IN_MS = 2000;

type PushState = {
  status: PushStatus;
  /** The id the API gave this browser's subscription, known once registered or synced. */
  deviceId?: string;
};

// The state is shared by every component of the page (mobile prompt, profile tab)
let currentState: PushState = { status: 'loading' };
const listeners = new Set<() => void>();
// The endpoint already sent to the API during this page load
let syncedEndpoint: string | undefined;

function setState(state: PushState): void {
  if (state.status === currentState.status && state.deviceId === currentState.deviceId) return;
  currentState = state;
  for (const listener of listeners) listener();
}

const setStatus = (status: PushStatus) => setState({ status });

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getState = () => currentState;

function isStandalone(): boolean {
  const displayModeMatches = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  return isStandaloneDisplay(displayModeMatches, (navigator as Navigator & { standalone?: boolean }).standalone);
}

async function registerSubscription(input: PushSubscriptionInput): Promise<PushDeviceFieldsFragment> {
  const res = await fetchGql<RegisterPushSubscriptionMutation, RegisterPushSubscriptionMutationVariables>(
    RegisterPushSubscriptionDocument,
    { input },
  )();

  return match(res.registerPushSubscription)
    .with({ __typename: 'PushDevice' }, device => device)
    .with(rejectionPattern, rejection => {
      throw new Error(rejection.__typename);
    })
    .exhaustive();
}

/** Undefined when the API no longer knows this browser for the user: removed from another device. */
async function syncSubscription(input: PushSubscriptionInput): Promise<PushDeviceFieldsFragment | undefined> {
  const res = await fetchGql<SyncPushSubscriptionMutation, SyncPushSubscriptionMutationVariables>(
    SyncPushSubscriptionDocument,
    { input },
  )();

  return match(res.syncPushSubscription)
    .with({ __typename: 'PushDevice' }, device => device)
    .with({ __typename: 'NotFoundRejection' }, () => undefined)
    .with(rejectionPattern, rejection => {
      throw new Error(rejection.__typename);
    })
    .exhaustive();
}

/** Shows the last opening the sync just saved, without fetching the settings again. */
function putDevice(queryClient: QueryClient, device: PushDeviceFieldsFragment): void {
  queryClient.setQueryData<NotificationSettingsQuery>(NOTIFICATION_SETTINGS_QUERY_KEY, old =>
    old?.notificationSettings.__typename === 'NotificationSettings'
      ? {
          notificationSettings: {
            ...old.notificationSettings,
            pushDevices: old.notificationSettings.pushDevices.map(d => (d.id === device.id ? device : d)),
          },
        }
      : old,
  );
}

type RefreshContext = {
  publicKey: string | null | undefined;
  userId: UserId | undefined;
  queryClient: QueryClient;
};

/**
 * Reads the status of this device and syncs its subscription with the API once per page load. The sync
 * never subscribes a browser: when the user removed this device from another one, the browser
 * unsubscribes and push stays off here until the user turns it on again.
 */
async function refreshStatus({ publicKey, userId, queryClient }: RefreshContext): Promise<void> {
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

  const input = subscription ? toPushSubscriptionInput(subscription) : undefined;
  if (status !== 'on' || !subscription || !input) {
    setStatus(status);
    return;
  }

  if (syncedEndpoint === input.endpoint) {
    setState({ status, deviceId: currentState.deviceId });
    return;
  }

  syncedEndpoint = input.endpoint;
  try {
    const device = await syncSubscription(input);

    if (device) {
      putDevice(queryClient, device);
      setState({ status, deviceId: device.id });
      return;
    }

    // Removed from another device (or subscribed by another account): turned off here as well
    await subscription.unsubscribe().catch(() => undefined);
    syncedEndpoint = undefined;
    if (userId) new PushPromptService(userId).markTurnedOff();
    setStatus('off');
  } catch {
    // Offline or API down: still on, synced on the next visit
    syncedEndpoint = undefined;
    setState({ status, deviceId: currentState.deviceId });
  }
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
  const userId = useCurrentUserId();
  const { status, deviceId } = useSyncExternalStore(subscribe, getState, getState);
  const [busy, setBusy] = useState(false);
  const { data, isSuccess } = useNotificationSettingsQuery(undefined, {
    ...OPTIONAL_QUERY,
    select: d => d.notificationSettings,
  });
  const settings = data?.__typename === 'NotificationSettings' ? data : undefined;
  const publicKey = settings?.pushPublicKey;

  useEffect(() => {
    if (isSuccess) void refreshStatus({ publicKey, userId, queryClient });
  }, [isSuccess, publicKey, userId, queryClient]);

  const refreshDevices = useCallback(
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

      const device = await registerSubscription(input);
      syncedEndpoint = input.endpoint;
      setState({ status: 'on', deviceId: device.id });
      trackUsage('push_enabled');
      void refreshDevices();
      // A first notification right away: the user sees it works on this device
      void sendTest().catch(() => undefined);

      return 'enabled';
    } finally {
      setBusy(false);
    }
  }, [publicKey, refreshDevices, sendTest]);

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
      void refreshDevices();
    } finally {
      setBusy(false);
    }
  }, [refreshDevices]);

  return {
    status,
    /** The id of this browser among settings.pushDevices, while push is on here. */
    currentDeviceId: deviceId,
    busy,
    settings,
    enable,
    disable,
    sendTest,
  };
}
