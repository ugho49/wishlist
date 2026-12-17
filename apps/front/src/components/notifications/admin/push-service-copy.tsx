import type { ReactNode } from 'react';

import AppleIcon from '@mui/icons-material/Apple';
import DevicesIcon from '@mui/icons-material/Devices';
import GoogleIcon from '@mui/icons-material/Google';
import MicrosoftIcon from '@mui/icons-material/Microsoft';
import PublicIcon from '@mui/icons-material/Public';

import { PushService } from '../../../gql';

type PushServiceCopy = {
  label: string;
  /** The browsers that go through this push service. */
  browsers: string;
  icon: ReactNode;
};

export const PUSH_SERVICE_COPY: Record<PushService, PushServiceCopy> = {
  [PushService.Apple]: {
    label: 'Apple',
    browsers: 'Safari sur Mac, app sur iPhone ou iPad',
    icon: <AppleIcon fontSize="small" />,
  },
  [PushService.Google]: {
    label: 'Google',
    browsers: 'Chrome, Android et navigateurs Chromium',
    icon: <GoogleIcon fontSize="small" />,
  },
  [PushService.Mozilla]: {
    label: 'Mozilla',
    browsers: 'Firefox',
    icon: <PublicIcon fontSize="small" />,
  },
  [PushService.Microsoft]: {
    label: 'Microsoft',
    browsers: 'Edge sur Windows',
    icon: <MicrosoftIcon fontSize="small" />,
  },
  [PushService.Other]: {
    label: 'Autre',
    browsers: 'Navigateur non reconnu',
    icon: <DevicesIcon fontSize="small" />,
  },
};
