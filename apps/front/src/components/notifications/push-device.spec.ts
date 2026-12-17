import type { PushSubscriptionId } from '@wishlist/common';
import type { PushDevice } from './push-device';

import { describe, expect, it } from 'vitest';

import { PushService, UserSessionDeviceType } from '../../gql';
import { pushDeviceDetails, pushDeviceName, sortPushDevices } from './push-device';

const device = ({ id, ...overrides }: Partial<Omit<PushDevice, 'id'>> & { id: string }): PushDevice => ({
  id: id as PushSubscriptionId,
  service: PushService.Apple,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  device: {
    browser: 'Mobile Safari',
    browserVersion: '18.1',
    os: 'iOS',
    osVersion: '18.1',
    type: UserSessionDeviceType.Mobile,
    vendor: 'Apple',
    model: 'iPhone',
    label: 'Apple iPhone',
  },
  ...overrides,
});

describe('pushDeviceName', () => {
  it('should name the device and its browser', () => {
    expect(pushDeviceName(device({ id: 'phone' }))).toBe('Apple iPhone · Mobile Safari');
  });

  it('should only give the label of an unknown device', () => {
    const unknown = device({
      id: 'unknown',
      device: {
        browser: 'Navigateur inconnu',
        browserVersion: null,
        os: 'Système inconnu',
        osVersion: null,
        type: UserSessionDeviceType.Unknown,
        vendor: null,
        model: null,
        label: 'Appareil inconnu',
      },
    });

    expect(pushDeviceName(unknown)).toBe('Appareil inconnu');
    expect(pushDeviceDetails(unknown)).toBe('Safari sur Mac, app sur iPhone ou iPad');
  });
});

describe('pushDeviceDetails', () => {
  it('should give the system and its version', () => {
    expect(pushDeviceDetails(device({ id: 'phone' }))).toBe('iOS 18.1');
  });

  it('should give the system alone when its version is unknown', () => {
    const laptop = device({
      id: 'laptop',
      device: { ...device({ id: 'laptop' }).device, os: 'Linux', osVersion: null },
    });

    expect(pushDeviceDetails(laptop)).toBe('Linux');
  });
});

describe('sortPushDevices', () => {
  const old = device({ id: 'old', updatedAt: '2026-12-01T10:00:00.000Z' });
  const recent = device({ id: 'recent', updatedAt: '2026-12-15T10:00:00.000Z' });
  const current = device({ id: 'current', updatedAt: '2026-11-01T10:00:00.000Z' });

  it('should put the device opened last first', () => {
    expect(sortPushDevices([old, recent]).map(d => d.id)).toEqual(['recent', 'old']);
  });

  it('should put the current device first whatever its last opening', () => {
    expect(sortPushDevices([old, recent, current], 'current').map(d => d.id)).toEqual(['current', 'recent', 'old']);
  });
});
