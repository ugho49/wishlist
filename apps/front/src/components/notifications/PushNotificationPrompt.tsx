import type { PropsWithChildren, ReactNode } from 'react';
import type { RootState } from '../../core/store';

import { BellRing, Gift, PartyPopper, Share, SquarePlus, TreePine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { PushPromptService } from '../../core/services/push-prompt.service';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/cn';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { IconBadge } from '../user/IconBadge';
import { NotificationPreview } from './NotificationPreview';

/** Lets the page settle (and the profile picture prompt go first) before asking. */
const PROMPT_DELAY_IN_MS = 1500;

// At most once per page load, whatever happens to the layout
let promptedThisLoad = false;

const Point = ({
  badge,
  badgeClassName,
  children,
}: PropsWithChildren<{ badge: ReactNode; badgeClassName?: string }>) => (
  <li className="flex items-center gap-3 text-sm leading-snug">
    <IconBadge className={cn('size-9', badgeClassName)}>{badge}</IconBadge>
    <span>{children}</span>
  </li>
);

const STEP_CLASSES = 'rounded-full bg-primary font-semibold text-primary-foreground text-sm';
const INLINE_ICON_CLASSES = 'mx-1 inline size-4.5 align-text-bottom text-primary';

const POINTS: { icon: ReactNode; text: string }[] = [
  { icon: <PartyPopper />, text: 'Quand on vous invite à un événement' },
  { icon: <Gift />, text: 'Quand vos proches ajoutent des souhaits' },
  { icon: <TreePine />, text: 'Quand le tirage du Secret Santa est fait' },
];

const mapState = (state: RootState) => state.auth.user?.id;

type PushNotificationPromptProps = {
  /** Another prompt is on screen: wait for the next visit. */
  blocked: boolean;
};

/** Bottom sheet offering push notifications on a phone, right when the user opens the app. */
export const PushNotificationPrompt = ({ blocked }: PushNotificationPromptProps) => {
  const userId = useSelector(mapState);
  const { addToast } = useToast();
  const { status, busy, enable } = usePushNotifications();
  const [open, setOpen] = useState(false);
  const install = status === 'install';
  const eligible = status === 'off' || status === 'install';

  useEffect(() => {
    if (!userId || !eligible || blocked || promptedThisLoad) return;
    if (!new PushPromptService(userId).shouldPrompt()) return;

    const timer = setTimeout(() => {
      promptedThisLoad = true;
      setOpen(true);
    }, PROMPT_DELAY_IN_MS);

    return () => clearTimeout(timer);
  }, [userId, eligible, blocked]);

  const snooze = () => {
    if (userId) new PushPromptService(userId).snooze();
    setOpen(false);
  };

  const handleEnable = async () => {
    try {
      const outcome = await enable();

      if (outcome === 'enabled') {
        if (userId) new PushPromptService(userId).clearTurnedOff();
        addToast({ message: 'Notifications activées sur cet appareil 🎉', variant: 'success' });
        setOpen(false);
        return;
      }

      if (outcome === 'denied') {
        addToast({
          message: 'Notifications refusées : vous pourrez les autoriser dans les réglages de votre téléphone.',
          variant: 'info',
        });
      }
      snooze();
    } catch {
      addToast({ message: "Impossible d'activer les notifications. Réessayez dans un instant.", variant: 'error' });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={snooze}
      size="sm"
      title={install ? 'Les notifications sur votre iPhone' : 'Ne ratez plus aucune surprise'}
      description={
        install
          ? "Sur iPhone, elles arrivent par l'application ajoutée à l'écran d'accueil. Ça prend 10 secondes :"
          : 'Activez les notifications pour être prévenu directement sur votre téléphone.'
      }
      footer={
        install ? (
          <Button size="lg" fullWidth onClick={snooze}>
            J'ai compris
          </Button>
        ) : (
          <div className="flex w-full flex-col gap-1">
            <Button size="lg" fullWidth loading={busy} onClick={() => void handleEnable()}>
              <BellRing />
              Activer les notifications
            </Button>
            <Button variant="ghost" fullWidth onClick={snooze} disabled={busy}>
              Plus tard
            </Button>
          </div>
        )
      }
    >
      <NotificationPreview
        title="🎅 Le tirage Secret Santa est fait !"
        body="Découvrez à qui vous allez faire un cadeau."
      />

      {install ? (
        <ol className="mt-5 flex flex-col gap-3">
          <Point badge="1" badgeClassName={STEP_CLASSES}>
            Touchez
            <Share aria-hidden className={INLINE_ICON_CLASSES} />
            <strong>Partager</strong> dans Safari
          </Point>
          <Point badge="2" badgeClassName={STEP_CLASSES}>
            Choisissez
            <SquarePlus aria-hidden className={INLINE_ICON_CLASSES} />
            <strong>Sur l'écran d'accueil</strong>
          </Point>
          <Point badge="3" badgeClassName={STEP_CLASSES}>
            Ouvrez Wishlist depuis l'écran d'accueil et activez les notifications
          </Point>
        </ol>
      ) : (
        <>
          <ul className="mt-5 flex flex-col gap-3">
            {POINTS.map(point => (
              <Point key={point.text} badge={point.icon}>
                {point.text}
              </Point>
            ))}
          </ul>
          <p className="mt-4 text-muted-foreground text-xs">
            Vous choisissez quoi recevoir, et comment, depuis votre profil.
          </p>
        </>
      )}
    </Dialog>
  );
};
