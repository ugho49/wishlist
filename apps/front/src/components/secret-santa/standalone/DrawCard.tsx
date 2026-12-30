import type { SecretSantaUserItem } from '../secret-santa.types';
import type { SecretSantaActions } from '../useSecretSantaActions';

import { FeatureFlags } from '@wishlist/common';
import { EyeOff, RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useFeatureFlag } from '../../../hooks/useFeatureFlag';
import { useMustConfirmEmail } from '../../../hooks/useMustConfirmEmail';
import { Card } from '../../common/Card';
import { Button } from '../../ui/button';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { ConfirmEmailButton } from '../../user/ConfirmEmail';
import { ANONYMOUS_RESERVATIONS_TEXT } from '../anonymous-reservations-text';
import { CONFIRM_EMAIL_TO_DRAW_TEXT, drawBlockedReason } from '../draw-blocked-reason';

const READY_TEXT = 'Tout le monde est là ? Chacun recevra le nom de la personne à qui offrir.';

type DrawCardProps = {
  users: SecretSantaUserItem[];
  started: boolean;
  isPast: boolean;
  actions: SecretSantaActions;
};

/** The organizer launches the draw here, or cancels it. */
export const DrawCard = ({ users, started, isPast, actions }: DrawCardProps) => {
  const [confirming, setConfirming] = useState(false);
  const blockedReason = useMemo(
    () => (started ? undefined : drawBlockedReason(users, { isPast })),
    [users, started, isPast],
  );
  const mustConfirmEmail = useMustConfirmEmail() && !started && !blockedReason;

  const hideReservedByEnabled = useFeatureFlag(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);

  const confirm = () => {
    setConfirming(false);
    void (started ? actions.cancel() : actions.start());
  };

  return (
    <Card asChild className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <section>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg">{started ? 'Le tirage est fait' : 'Le tirage'}</h2>
          <p className="mt-0.5 text-muted-foreground text-sm">
            {started
              ? 'Chacun sait à qui offrir. Pour changer les participants, annulez le tirage puis relancez-le.'
              : (blockedReason ?? (mustConfirmEmail ? CONFIRM_EMAIL_TO_DRAW_TEXT : READY_TEXT))}
          </p>
          {hideReservedByEnabled && !started && !isPast ? (
            <p className="mt-2 flex items-start gap-2 text-muted-foreground text-sm">
              <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              {ANONYMOUS_RESERVATIONS_TEXT}
            </p>
          ) : null}
        </div>
        {mustConfirmEmail ? (
          <ConfirmEmailButton size="lg" className="w-full sm:w-auto" />
        ) : (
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
        )}
        <ConfirmDialog
          open={confirming}
          onCancel={() => setConfirming(false)}
          onConfirm={confirm}
          title={started ? 'Annuler le tirage ?' : 'Lancer le tirage ?'}
          text={
            started
              ? 'Le tirage actuel sera perdu, et les participants prévenus.'
              : `Les ${users.length} participants recevront un message avec le nom de la personne à qui offrir.${hideReservedByEnabled ? ` ${ANONYMOUS_RESERVATIONS_TEXT}` : ''}`
          }
          confirmLabel={started ? 'Annuler le tirage' : 'Lancer le tirage'}
          cancelLabel={started ? 'Le garder' : 'Pas encore'}
          destructive={started}
        />
      </section>
    </Card>
  );
};
