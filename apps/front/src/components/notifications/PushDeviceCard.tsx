import type { ReactNode } from 'react';
import type { RootState } from '../../core/store';
import type { PushStatus } from '../../pwa/push-notifications';

import BlockIcon from '@mui/icons-material/Block';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import NotificationsOffOutlinedIcon from '@mui/icons-material/NotificationsOffOutlined';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import { Alert, alpha, Box, Button, Skeleton, Switch, styled, Typography } from '@mui/material';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { match } from 'ts-pattern';

import { PushPromptService } from '../../core/services/push-prompt.service';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { useToast } from '../../hooks/useToast';
import { isIosSafariUserAgent } from '../../pwa/pwa-install';
import { brandColors } from '../../theme';
import { Card } from '../common/Card';
import { InstallAppDialog } from '../pwa/InstallAppDialog';

type Tone = 'active' | 'neutral' | 'warning';

const Header = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

const StatusIcon = styled(Box, { shouldForwardProp: prop => prop !== 'tone' })<{ tone: Tone }>(({ theme, tone }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 48,
  height: 48,
  borderRadius: 14,
  ...match(tone)
    .with('active', () => ({ color: theme.palette.common.white, backgroundColor: theme.palette.primary.main }))
    .with('warning', () => ({
      color: theme.palette.warning.dark,
      backgroundColor: alpha(theme.palette.warning.main, 0.14),
    }))
    .with('neutral', () => ({ color: theme.palette.text.secondary, backgroundColor: theme.palette.grey[100] }))
    .exhaustive(),
}));

const Texts = styled(Box)({
  flex: 1,
  minWidth: 0,
});

const Title = styled(Typography)(({ theme }) => ({
  fontFamily: theme.typography.h1.fontFamily,
  fontSize: '1.1rem',
  fontWeight: 500,
  lineHeight: 1.3,
  color: theme.palette.text.primary,
}));

const StatusLine = styled(Typography, { shouldForwardProp: prop => prop !== 'tone' })<{ tone: Tone }>(
  ({ theme, tone }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
    fontSize: '0.85rem',
    fontWeight: 500,
    color: theme.palette.text.secondary,
    '&::before': {
      content: '""',
      width: 8,
      height: 8,
      borderRadius: '50%',
      backgroundColor: match(tone)
        .with('active', () => theme.palette.success.main)
        .with('warning', () => theme.palette.warning.main)
        .with('neutral', () => theme.palette.grey[400])
        .exhaustive(),
    },
  }),
);

const Description = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(2),
  lineHeight: 1.5,
  color: theme.palette.text.secondary,
}));

const Footer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
  marginTop: theme.spacing(2),
  paddingTop: theme.spacing(2),
  borderTop: `1px solid ${theme.palette.grey[200]}`,
}));

const DeviceCount = styled(Typography)(({ theme }) => ({
  padding: theme.spacing(0.5, 1.25),
  borderRadius: 999,
  fontSize: '0.8rem',
  fontWeight: 500,
  color: theme.palette.primary.main,
  backgroundColor: brandColors.mistLight,
}));

const StatusAlert = styled(Alert)(({ theme }) => ({
  marginTop: theme.spacing(2),
  borderRadius: 12,
}));

type StatusCopy = {
  tone: Tone;
  icon: ReactNode;
  label: string;
  description?: string;
};

const STATUS_COPY: Record<Exclude<PushStatus, 'loading' | 'unconfigured'>, StatusCopy> = {
  on: {
    tone: 'active',
    icon: <NotificationsActiveIcon />,
    label: 'Activées sur cet appareil',
    description: 'Vous êtes prévenu ici, même quand Wishlist est fermé.',
  },
  off: {
    tone: 'neutral',
    icon: <NotificationsOffOutlinedIcon />,
    label: 'Désactivées sur cet appareil',
    description: 'Activez-les pour être prévenu ici, même quand Wishlist est fermé.',
  },
  denied: {
    tone: 'warning',
    icon: <BlockIcon />,
    label: 'Bloquées par le navigateur',
  },
  install: {
    tone: 'neutral',
    icon: <PhoneIphoneIcon />,
    label: "À activer depuis l'application",
    description: "Sur iPhone et iPad, les notifications arrivent par Wishlist ajoutée à l'écran d'accueil.",
  },
  unsupported: {
    tone: 'neutral',
    icon: <NotificationsOffOutlinedIcon />,
    label: 'Non disponibles sur ce navigateur',
    description: 'Ce navigateur ne reçoit pas les notifications push : elles vous arrivent par e-mail.',
  },
};

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

const mapState = (state: RootState) => state.auth.user?.id;

export const PushDeviceCard = () => {
  const userId = useSelector(mapState);
  const { addToast } = useToast();
  const { status, busy, settings, enable, disable, sendTest } = usePushNotifications();
  const [testing, setTesting] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const deviceCount = settings?.pushDeviceCount ?? 0;

  if (status === 'unconfigured') {
    return null;
  }

  const handleToggle = async (checked: boolean) => {
    try {
      if (!checked) {
        await disable();
        if (userId) new PushPromptService(userId).markTurnedOff();
        addToast({ message: 'Notifications push désactivées sur cet appareil', variant: 'info' });
        return;
      }

      const outcome = await enable();
      if (outcome === 'enabled') {
        if (userId) new PushPromptService(userId).clearTurnedOff();
        addToast({ message: 'Notifications activées sur cet appareil 🎉', variant: 'success' });
      }
    } catch {
      addToast({ message: 'Impossible de modifier les notifications. Réessayez dans un instant.', variant: 'error' });
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      await sendTest();
      addToast({ message: 'Notification envoyée, elle arrive dans quelques secondes', variant: 'success' });
    } catch {
      addToast({ message: "La notification de test n'a pas pu être envoyée", variant: 'error' });
    } finally {
      setTesting(false);
    }
  };

  if (status === 'loading') {
    return (
      <Card>
        <Header>
          <Skeleton variant="rounded" width={48} height={48} sx={{ borderRadius: '14px' }} />
          <Texts>
            <Skeleton width="60%" />
            <Skeleton width="30%" />
          </Texts>
        </Header>
      </Card>
    );
  }

  const copy = STATUS_COPY[status];
  const toggleable = status === 'on' || status === 'off';
  const otherDevices = status === 'on' ? deviceCount - 1 : deviceCount;

  return (
    <Card>
      <Header>
        <StatusIcon tone={copy.tone}>{copy.icon}</StatusIcon>
        <Texts>
          <Title>Notifications push</Title>
          <StatusLine tone={copy.tone}>{copy.label}</StatusLine>
        </Texts>
        {toggleable && (
          <Switch
            checked={status === 'on'}
            disabled={busy}
            onChange={event => void handleToggle(event.target.checked)}
            slotProps={{ input: { 'aria-label': 'Notifications push sur cet appareil' } }}
          />
        )}
      </Header>

      {copy.description && <Description variant="body2">{copy.description}</Description>}

      {status === 'denied' && (
        <StatusAlert severity="warning">
          Vous avez bloqué les notifications pour Wishlist. Autorisez-les dans les réglages du site (le cadenas à côté
          de l'adresse) ou de votre téléphone, puis rechargez la page.
        </StatusAlert>
      )}

      {(status === 'on' || status === 'install' || otherDevices > 0) && (
        <Footer>
          {deviceCount > 0 ? (
            <DeviceCount>
              {status === 'on'
                ? `Activées sur ${plural(deviceCount, 'appareil')}`
                : `Activées sur ${plural(otherDevices, 'autre appareil')}`}
            </DeviceCount>
          ) : (
            <span />
          )}

          {status === 'on' && (
            <Button
              size="small"
              startIcon={<SendOutlinedIcon />}
              loading={testing}
              loadingPosition="start"
              onClick={() => void handleTest()}
            >
              Envoyer un test
            </Button>
          )}

          {status === 'install' && (
            <Button size="small" variant="outlined" onClick={() => setInstallHelpOpen(true)}>
              Voir comment
            </Button>
          )}
        </Footer>
      )}

      <InstallAppDialog
        open={installHelpOpen}
        mode="ios"
        showSafariHint={
          !isIosSafariUserAgent(window.navigator.userAgent, window.navigator.maxTouchPoints, window.navigator.platform)
        }
        onClose={() => setInstallHelpOpen(false)}
      />
    </Card>
  );
};
