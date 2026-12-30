import type { LucideIcon } from 'lucide-react';

import { FeatureFlags } from '@wishlist/common';
import { CalendarX, Check, CircleCheck, EyeOff, MailCheck, Play, RotateCcw, TreePine } from 'lucide-react';

import { useFeatureFlag } from '../../hooks/useFeatureFlag';
import { useMustConfirmEmail } from '../../hooks/useMustConfirmEmail';
import { cn } from '../../utils/cn';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { ConfirmEmailButton } from '../user/ConfirmEmail';
import { ANONYMOUS_RESERVATIONS_TEXT } from './anonymous-reservations-text';
import { CONFIRM_EMAIL_TO_DRAW_TEXT } from './draw-blocked-reason';

const LAUNCH_CONFIRM_TEXT = 'Chaque participant recevra un email avec le nom de la personne à qui offrir.';

export type SecretSantaStep = {
  label: string;
  hint: string;
  state: 'done' | 'current' | 'todo';
};

type SecretSantaStatusCardProps = {
  started: boolean;
  eventInPast: boolean;
  drawBlockedReason?: string;
  steps: SecretSantaStep[];
  loading: boolean;
  onStart: () => void;
  onCancel: () => void;
};

type StatusContent = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  subtitle: string;
  muted?: boolean;
};

const getStatusContent = ({
  started,
  eventInPast,
  drawBlockedReason,
  mustConfirmEmail,
}: Pick<SecretSantaStatusCardProps, 'started' | 'eventInPast' | 'drawBlockedReason'> & {
  mustConfirmEmail: boolean;
}): StatusContent => {
  if (started) {
    return {
      icon: CircleCheck,
      eyebrow: 'Secret Santa · tirage effectué',
      title: 'Le tirage est fait\u00a0!',
      subtitle:
        'Chaque participant a reçu par email le nom de la personne à qui offrir. Pour changer la liste, annulez le tirage puis relancez-le : tout le monde recevra un nouveau tirage.',
    };
  }
  if (eventInPast) {
    return {
      icon: CalendarX,
      eyebrow: 'Secret Santa · brouillon',
      title: "L'évènement est passé",
      subtitle: 'Le tirage ne peut plus être lancé.',
      muted: true,
    };
  }
  if (drawBlockedReason) {
    return {
      icon: TreePine,
      eyebrow: 'Secret Santa · brouillon',
      title: 'Encore un petit effort',
      subtitle: drawBlockedReason,
    };
  }
  if (mustConfirmEmail) {
    return {
      icon: MailCheck,
      eyebrow: 'Secret Santa · brouillon',
      title: "Plus qu'une étape",
      subtitle: CONFIRM_EMAIL_TO_DRAW_TEXT,
    };
  }
  return {
    icon: TreePine,
    eyebrow: 'Secret Santa · brouillon',
    title: 'Tout est prêt pour le tirage\u00a0!',
    subtitle:
      'Au lancement, chacun reçoit par email le nom de la personne à qui offrir. Réglages et participants seront ensuite figés.',
  };
};

const STEP_DOT: Record<SecretSantaStep['state'], string> = {
  done: 'border-success bg-success text-success-foreground',
  current: 'border-success bg-card text-success ring-4 ring-success/15',
  todo: 'bg-card text-muted-foreground',
};

const ACTION_CLASSES = 'w-full sm:w-auto';

export const SecretSantaStatusCard = ({
  started,
  eventInPast,
  drawBlockedReason,
  steps,
  loading,
  onStart,
  onCancel,
}: SecretSantaStatusCardProps) => {
  const mustConfirmEmail = useMustConfirmEmail() && !started && !eventInPast && !drawBlockedReason;
  const content = getStatusContent({ started, eventInPast, drawBlockedReason, mustConfirmEmail });
  const hideReservedByEnabled = useFeatureFlag(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);
  const showAnonymousReservationsNote = hideReservedByEnabled && !started && !eventInPast;
  const Icon = content.icon;

  return (
    <Card asChild className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-6">
      <section aria-label="Statut du Secret Santa">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className={cn(
              'flex size-12 shrink-0 items-center justify-center rounded-2xl',
              content.muted ? 'bg-muted text-muted-foreground' : 'bg-success-soft text-success',
            )}
          >
            <Icon aria-hidden className="size-6" />
          </span>
          <div className="min-w-0">
            <p className={cn('font-medium text-xs', content.muted ? 'text-muted-foreground' : 'text-success')}>
              {content.eyebrow}
            </p>
            <h2 className="text-xl leading-snug">{content.title}</h2>
            <p className="mt-1 text-muted-foreground text-sm leading-relaxed">{content.subtitle}</p>
            {showAnonymousReservationsNote ? (
              <p className="mt-2 flex items-start gap-2 text-muted-foreground text-sm leading-relaxed">
                <EyeOff aria-hidden className="mt-1 size-4 shrink-0 text-success" />
                {ANONYMOUS_RESERVATIONS_TEXT}
              </p>
            ) : null}
          </div>
        </div>

        <div className="max-sm:order-last">
          {mustConfirmEmail && <ConfirmEmailButton className={ACTION_CLASSES} />}
          {started && (
            <ConfirmButton
              confirmTitle="Annuler le tirage ?"
              confirmText="Le tirage actuel sera perdu. Vous pourrez modifier les participants puis relancer un nouveau tirage."
              confirmButton="Annuler le tirage"
              cancelButton="Garder le tirage"
              destructive
              variant="outline"
              className={ACTION_CLASSES}
              loading={loading}
              disabled={loading}
              onClick={onCancel}
            >
              <RotateCcw />
              Annuler le tirage
            </ConfirmButton>
          )}
          {!started && !mustConfirmEmail && (
            <ConfirmButton
              confirmTitle="Lancer le tirage ?"
              confirmText={
                hideReservedByEnabled ? `${LAUNCH_CONFIRM_TEXT} ${ANONYMOUS_RESERVATIONS_TEXT}` : LAUNCH_CONFIRM_TEXT
              }
              confirmButton="Lancer le tirage"
              className={ACTION_CLASSES}
              loading={loading}
              disabled={loading || eventInPast || Boolean(drawBlockedReason)}
              onClick={onStart}
            >
              <Play />
              Lancer le tirage
            </ConfirmButton>
          )}
        </div>

        <ol aria-label="Étapes du Secret Santa" className="grid grid-cols-3 border-t pt-5 sm:col-span-2">
          {steps.map((step, index) => (
            <li
              key={step.label}
              aria-current={step.state === 'current' ? 'step' : undefined}
              className={cn(
                'relative flex flex-col items-center text-center after:absolute after:top-3.5 after:right-[calc(-50%+1.5rem)] after:left-[calc(50%+1.5rem)] after:h-0.5 after:rounded-full last:after:hidden',
                step.state === 'done' ? 'after:bg-success/50' : 'after:bg-border',
              )}
            >
              <span
                className={cn(
                  'mb-1.5 flex size-7 items-center justify-center rounded-full border-2 font-semibold text-xs',
                  STEP_DOT[step.state],
                )}
              >
                {step.state === 'done' ? <Check aria-hidden className="size-4" strokeWidth={3} /> : index + 1}
              </span>
              <span className="font-medium text-sm">{step.label}</span>
              <span className="text-muted-foreground text-xs">{step.hint}</span>
            </li>
          ))}
        </ol>
      </section>
    </Card>
  );
};
