import type { SecretSantaUserItem } from '../secret-santa.types';
import type { StandaloneSecretSantaActions } from './useStandaloneSecretSantaActions';

import { SecretSantaDrawService } from '@wishlist/common';
import { RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '../../ui/button';
import { ConfirmDialog } from '../../ui/confirm-dialog';

const MIN_PARTICIPANTS = 2;

const getBlockedReason = (users: SecretSantaUserItem[], isPast: boolean) => {
  if (isPast) return "La date de l'échange est passée : changez-la pour lancer le tirage.";
  if (users.length < MIN_PARTICIPANTS)
    return `Il faut au moins ${MIN_PARTICIPANTS} participants pour lancer le tirage.`;
  const { isPossible, reason } = new SecretSantaDrawService(users).isDrawPossible();
  return isPossible ? undefined : reason;
};

type DrawCardProps = {
  users: SecretSantaUserItem[];
  started: boolean;
  isPast: boolean;
  actions: StandaloneSecretSantaActions;
};

/** The organizer launches the draw here, or cancels it. */
export const DrawCard = ({ users, started, isPast, actions }: DrawCardProps) => {
  const [confirming, setConfirming] = useState(false);
  const blockedReason = useMemo(
    () => (started ? undefined : getBlockedReason(users, isPast)),
    [users, started, isPast],
  );

  const confirm = () => {
    setConfirming(false);
    void (started ? actions.cancel() : actions.start());
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:p-5">
      <div className="min-w-0 flex-1">
        <h2 className="text-lg">{started ? 'Le tirage est fait' : 'Le tirage'}</h2>
        <p className="mt-0.5 text-muted-foreground text-sm">
          {started
            ? 'Chacun sait à qui offrir. Pour changer les participants, annulez le tirage puis relancez-le.'
            : (blockedReason ?? 'Tout le monde est là ? Chacun recevra le nom de la personne à qui offrir.')}
        </p>
      </div>
      <Button
        variant={started ? 'outline' : 'primary'}
        size={started ? 'md' : 'lg'}
        className="w-full sm:w-auto"
        disabled={Boolean(blockedReason)}
        loading={actions.isPending}
        onClick={() => setConfirming(true)}
      >
        {started ? <RotateCcw /> : <Sparkles />}
        {started ? 'Annuler le tirage' : 'Lancer le tirage'}
      </Button>
      <ConfirmDialog
        open={confirming}
        onCancel={() => setConfirming(false)}
        onConfirm={confirm}
        title={started ? 'Annuler le tirage ?' : 'Lancer le tirage ?'}
        text={
          started
            ? 'Le tirage actuel sera perdu, et les participants prévenus.'
            : `Les ${users.length} participants recevront un message avec le nom de la personne à qui offrir.`
        }
        confirmLabel={started ? 'Annuler le tirage' : 'Lancer le tirage'}
        cancelLabel={started ? 'Le garder' : 'Pas encore'}
        destructive={started}
      />
    </section>
  );
};
