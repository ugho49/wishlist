import { type PushDeviceFieldsFragment, UserSessionDeviceType } from '../../gql';
import { PUSH_SERVICE_COPY } from './push-service-copy';

export type PushDevice = PushDeviceFieldsFragment;

/** No user agent was sent with the subscription: only the push service tells the browser. */
const isUnknown = (device: PushDevice) => device.device.type === UserSessionDeviceType.Unknown;

/** "Apple iPhone · Mobile Safari": the device, then the browser, as several browsers of a computer may have push on. */
export function pushDeviceName(device: PushDevice): string {
  return isUnknown(device) ? device.device.label : `${device.device.label} · ${device.device.browser}`;
}

/** The system of the device, or the browsers of its push service when the device is unknown. */
export function pushDeviceDetails(device: PushDevice): string {
  if (isUnknown(device)) return PUSH_SERVICE_COPY[device.service].browsers;
  return [device.device.os, device.device.osVersion].filter(Boolean).join(' ');
}

/** The current device first, then the device opened last. */
export function sortPushDevices<T extends PushDevice>(devices: T[], currentDeviceId?: string): T[] {
  return [...devices].sort((a, b) => {
    if (a.id === currentDeviceId) return -1;
    if (b.id === currentDeviceId) return 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}
