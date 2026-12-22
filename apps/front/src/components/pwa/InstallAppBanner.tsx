import { useState } from 'react';

import { usePwaInstall } from '../../hooks/usePwaInstall';
import { useToast } from '../../hooks/useToast';
import { isIosSafariUserAgent } from '../../pwa/pwa-install';
import { Button } from '../ui/button';
import { InstallAppDialog } from './InstallAppDialog';

export const InstallAppBanner = () => {
  const { addToast } = useToast();
  const { canOfferInstall, canNativeInstall, ios, promptInstall } = usePwaInstall();
  const [helpOpen, setHelpOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (!canOfferInstall) {
    return null;
  }

  const showSafariHint =
    ios &&
    !isIosSafariUserAgent(window.navigator.userAgent, window.navigator.maxTouchPoints, window.navigator.platform);

  const handleInstall = async () => {
    if (!canNativeInstall) {
      setHelpOpen(true);
      return;
    }

    setInstalling(true);

    try {
      const outcome = await promptInstall();

      if (outcome === 'accepted') {
        addToast({ message: "Wishlist va s'installer sur cet appareil", variant: 'success' });
        return;
      }

      if (outcome === 'unavailable') {
        setHelpOpen(true);
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleInstallClick = () => {
    void handleInstall();
  };

  const handleHelpClose = () => setHelpOpen(false);

  return (
    <section
      aria-label="Installer l'application"
      className="mb-5 flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary/5 px-3 py-2.5"
    >
      <img src="/icon_192x192.png" alt="" className="size-10 shrink-0 rounded-xl bg-white p-1.5 shadow-soft" />
      <div className="min-w-0 flex-1 leading-snug">
        <p className="font-medium text-sm">Installer l'application</p>
        <p className="text-muted-foreground text-xs">Retrouvez vos listes depuis l'écran d'accueil</p>
      </div>
      <Button size="sm" onClick={handleInstallClick} loading={installing} className="h-10">
        Installer
      </Button>

      <InstallAppDialog
        open={helpOpen}
        mode={ios ? 'ios' : 'manual'}
        showSafariHint={showSafariHint}
        onClose={handleHelpClose}
      />
    </section>
  );
};
