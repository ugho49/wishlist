import type { ReactNode } from 'react';
import type { RootState } from '../../core/store';
import type { PushStatus } from '../../pwa/push-notifications';

import { Ban, BellOff, BellRing, Send, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';

import { PushPromptService } from '../../core/services/push-prompt.service';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { useToast } from '../../hooks/useToast';
import { isIosSafariUserAgent } from '../../pwa/pwa-install';
import { cn } from '../../utils/cn';
import { Card } from '../common/Card';
import { InstallAppDialog } from '../pwa/InstallAppDialog';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Switch } from '../ui/choice';
import { Skeleton } from '../ui/feedback';
import { IconBadge } from '../user/IconBadge';
import { PushDeviceList } from './PushDeviceList';

type Tone = 'active' | 'neutral' | 'warning';

const TONES: Record<Tone, { badge: string; dot: string }> = {
  active: { badge: 'bg-primary text-primary-foreground', dot: 'bg-success' },
  warning: { badge: 'bg-warning-soft text-warning', dot: 'bg-warning' },
  neutral: { badge: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground/60' },
};

type StatusCopy = {
  tone: Tone;
  icon: ReactNode;
  label: string;
  description?: string;
};

const STATUS_COPY: Record<Exclude<PushStatus, 'loading' | 'unconfigured'>, StatusCopy> = {
  on: {
    tone: 'active',
    icon: <BellRing />,
    label: 'Activées sur cet appareil',
    description: 'Vous êtes prévenu ici, même quand Wishlist est fermé.',
  },
  off: {
    tone: 'neutral',
    icon: <BellOff />,
    label: 'Désactivées sur cet appareil',
    description: 'Activez-les pour être prévenu ici, même quand Wishlist est fermé.',
  },
  denied: {
    tone: 'warning',
    icon: <Ban />,
    label: 'Bloquées par le navigateur',
  },
  install: {
    tone: 'neutral',
    icon: <Smartphone />,
    label: "À activer depuis l'application",
    description: "Sur iPhone et iPad, les notifications arrivent par Wishlist ajoutée à l'écran d'accueil.",
  },
  unsupported: {
    tone: 'neutral',
    icon: <BellOff />,
    label: 'Non disponibles sur ce navigateur',
    description: 'Ce navigateur ne reçoit pas les notifications push : elles vous arrivent par e-mail.',
  },
};

const mapState = (state: RootState) => state.auth.user?.id;

export const PushDeviceCard = () => {
  const userId = useSelector(mapState);
  const { addToast } = useToast();
  const { status, currentDeviceId, busy, settings, enable, disable, sendTest } = usePushNotifications();
  const [testing, setTesting] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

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
      <Card className="flex items-center gap-4">
        <Skeleton className="size-12 rounded-2xl" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </Card>
    );
  }

  const copy = STATUS_COPY[status];
  const tone = TONES[copy.tone];
  const toggleable = status === 'on' || status === 'off';

  return (
    <Card>
      <div className="flex items-center gap-3.5">
        <IconBadge className={cn('size-12 rounded-2xl [&_svg]:size-6', tone.badge)}>{copy.icon}</IconBadge>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug">Notifications push</h2>
          <p className="flex items-baseline gap-1.5 text-muted-foreground text-sm leading-snug">
            <span aria-hidden className={cn('size-2 shrink-0 rounded-full', tone.dot)} />
            {copy.label}
          </p>
        </div>
        {toggleable ? (
          <Switch
            checked={status === 'on'}
            disabled={busy}
            onCheckedChange={checked => void handleToggle(checked)}
            aria-label="Notifications push sur cet appareil"
          />
        ) : null}
      </div>

      {copy.description ? (
        <p className="mt-4 text-muted-foreground text-sm leading-relaxed">{copy.description}</p>
      ) : null}

      {status === 'denied' ? (
        <Alert severity="warning" className="mt-4">
          Vous avez bloqué les notifications pour Wishlist. Autorisez-les dans les réglages du site (le cadenas à côté
          de l'adresse) ou de votre téléphone, puis rechargez la page.
        </Alert>
      ) : null}

      {status === 'on' ? (
        <Button variant="secondary" loading={testing} onClick={() => void handleTest()} className="mt-3 max-sm:w-full">
          <Send />
          Envoyer un test
        </Button>
      ) : null}

      {status === 'install' ? (
        <Button variant="outline" onClick={() => setInstallHelpOpen(true)} className="mt-3 max-sm:w-full">
          Voir comment
        </Button>
      ) : null}

      <PushDeviceList devices={settings?.pushDevices ?? []} currentDeviceId={currentDeviceId} />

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
