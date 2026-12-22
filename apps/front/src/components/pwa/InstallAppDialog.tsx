import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';

export type InstallAppDialogMode = 'ios' | 'manual';

type InstallAppDialogProps = {
  open: boolean;
  mode: InstallAppDialogMode;
  showSafariHint?: boolean;
  onClose: () => void;
};

const COPY = {
  ios: {
    description: "Sur iPhone, ajoutez Wishlist à l'écran d'accueil depuis le menu de partage.",
    steps: [
      'Appuyez sur le bouton Partager (le carré avec une flèche).',
      "Choisissez « Sur l'écran d'accueil ».",
      'Confirmez avec « Ajouter ».',
    ],
  },
  manual: {
    description: 'Votre navigateur peut installer Wishlist depuis son menu.',
    steps: [
      'Ouvrez le menu du navigateur.',
      "Choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil ».",
      "Confirmez l'installation.",
    ],
  },
} as const;

export const InstallAppDialog = ({ open, mode, showSafariHint = false, onClose }: InstallAppDialogProps) => {
  const copy = COPY[mode];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Installer Wishlist"
      description={copy.description}
      footer={
        <Button onClick={onClose} className="w-full sm:w-auto">
          J'ai compris
        </Button>
      }
    >
      <img src="/icon_192x192.png" alt="" className="mx-auto mt-2 size-20 rounded-2xl bg-white p-2 shadow-soft" />
      <ol className="mt-5 flex flex-col gap-3">
        {copy.steps.map((step, index) => (
          <li key={step} className="flex items-center gap-3 text-sm leading-snug">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
            >
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      {showSafariHint ? (
        <Alert className="mt-4">Ouvrez wishlistapp.fr dans Safari pour ajouter l'icône à l'écran d'accueil.</Alert>
      ) : null}
    </Dialog>
  );
};
