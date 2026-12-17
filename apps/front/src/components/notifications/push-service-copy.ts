import { PushService } from '../../gql';

type PushServiceCopy = {
  label: string;
  /** The browsers that go through this push service. */
  browsers: string;
};

export const PUSH_SERVICE_COPY: Record<PushService, PushServiceCopy> = {
  [PushService.Apple]: { label: 'Apple', browsers: 'Safari sur Mac, app sur iPhone ou iPad' },
  [PushService.Google]: { label: 'Google', browsers: 'Chrome, Android et navigateurs Chromium' },
  [PushService.Mozilla]: { label: 'Mozilla', browsers: 'Firefox' },
  [PushService.Microsoft]: { label: 'Microsoft', browsers: 'Edge sur Windows' },
  [PushService.Other]: { label: 'Autre', browsers: 'Navigateur non reconnu' },
};
