import { Gift, X } from 'lucide-react';
import { useState } from 'react';

import { NewFeatureBadge } from '../event/NewFeatureBadge';
import { Button } from '../ui/button';

const DISMISS_KEY = 'wl_shared_reservation_intro_dismissed';

const readDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === 'true';
  } catch {
    return false;
  }
};

const persistDismissed = () => {
  try {
    localStorage.setItem(DISMISS_KEY, 'true');
  } catch {
    // Ignore if localStorage is unavailable
  }
};

export const SharedReservationIntro = () => {
  const [visible, setVisible] = useState(() => !readDismissed());

  if (!visible) {
    return null;
  }

  return (
    <div className="relative mb-5 flex gap-3 rounded-2xl border bg-muted p-4 pr-12 md:px-5">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Fermer"
        className="absolute top-1 right-1 text-muted-foreground"
        onClick={() => {
          persistDismissed();
          setVisible(false);
        }}
      >
        <X />
      </Button>

      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary max-sm:hidden">
        <Gift aria-hidden className="size-5" />
      </span>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="font-heading font-semibold leading-snug">Plusieurs personnes peuvent réserver un cadeau</p>
          <NewFeatureBadge />
        </div>
        <p className="mt-1 text-muted-foreground text-sm leading-normal">
          Un souhait n’est plus limité à une seule personne. Par exemple, si Marie réserve un vélo, Paul et Léa peuvent
          aussi cliquer sur « Participer » pour s’y joindre — pratique pour un cadeau à plusieurs. Le badge Réservé
          affiche qui s’est inscrit.
        </p>
      </div>
    </div>
  );
};
