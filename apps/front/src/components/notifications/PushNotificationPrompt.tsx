import type { ReactNode } from 'react';
import type { RootState } from '../../core/store';

import AddBoxOutlinedIcon from '@mui/icons-material/AddBoxOutlined';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import CelebrationIcon from '@mui/icons-material/Celebration';
import ForestIcon from '@mui/icons-material/Forest';
import IosShareIcon from '@mui/icons-material/IosShare';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { alpha, Box, Button, Drawer, styled, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { PushPromptService } from '../../core/services/push-prompt.service';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { useToast } from '../../hooks/useToast';
import { brandColors } from '../../theme';
import { NotificationPreview } from './NotificationPreview';

/** Lets the page settle (and the profile picture prompt go first) before asking. */
const PROMPT_DELAY_IN_MS = 1500;

// At most once per page load, whatever happens to the layout
let promptedThisLoad = false;

const Sheet = styled(Drawer)(({ theme }) => ({
  // Above the mobile bottom navigation (drawer + 1)
  zIndex: theme.zIndex.modal,
  '& .MuiDrawer-paper': {
    maxWidth: 520,
    margin: '0 auto',
    padding: theme.spacing(1.25, 2.5, 0),
    paddingBottom: `calc(${theme.spacing(2.5)} + env(safe-area-inset-bottom))`,
    borderRadius: '28px 28px 0 0',
    backgroundColor: theme.palette.common.white,
  },
}));

const Handle = styled('div')(({ theme }) => ({
  width: 40,
  height: 4,
  margin: theme.spacing(0, 'auto', 1.5),
  borderRadius: 999,
  backgroundColor: theme.palette.grey[300],
}));

const Title = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(2),
  fontFamily: theme.typography.h1.fontFamily,
  fontSize: '1.35rem',
  fontWeight: 600,
  lineHeight: 1.25,
  textAlign: 'center',
  color: theme.palette.text.primary,
}));

const Description = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(1),
  textAlign: 'center',
  lineHeight: 1.5,
  color: theme.palette.text.secondary,
}));

const Points = styled('ul')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
  margin: theme.spacing(2, 0, 0),
  padding: 0,
  listStyle: 'none',
}));

const Point = styled('li')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  fontSize: '0.92rem',
  lineHeight: 1.35,
  color: theme.palette.text.primary,
}));

const PointIcon = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 32,
  height: 32,
  borderRadius: 10,
  color: theme.palette.primary.main,
  backgroundColor: brandColors.mistLight,
  '& svg': {
    fontSize: 19,
  },
}));

const StepNumber = styled(PointIcon)(({ theme }) => ({
  fontWeight: 700,
  fontSize: '0.9rem',
  color: theme.palette.common.white,
  backgroundColor: theme.palette.primary.main,
}));

const InlineIcon = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  verticalAlign: 'text-bottom',
  margin: theme.spacing(0, 0.25),
  color: theme.palette.primary.main,
  '& svg': {
    fontSize: 18,
  },
}));

const Actions = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.25),
  marginTop: theme.spacing(2.5),
}));

const PrimaryButton = styled(Button)(({ theme }) => ({
  padding: theme.spacing(1.375, 3),
  borderRadius: 999,
  fontSize: '1rem',
  fontWeight: 600,
  boxShadow: `0 8px 20px ${alpha(theme.palette.primary.main, 0.28)}`,
}));

const Footnote = styled(Typography)(({ theme }) => ({
  display: 'block',
  marginTop: theme.spacing(0.5),
  textAlign: 'center',
  color: theme.palette.text.secondary,
}));

const POINTS: { icon: ReactNode; text: string }[] = [
  { icon: <CelebrationIcon />, text: 'Quand on vous invite à un événement' },
  { icon: <CardGiftcardIcon />, text: 'Quand vos proches ajoutent des souhaits' },
  { icon: <ForestIcon />, text: 'Quand le tirage du Secret Santa est fait' },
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
  const variant = status === 'install' ? 'install' : 'enable';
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
    <Sheet anchor="bottom" open={open} onClose={snooze} aria-labelledby="push-prompt-title">
      <Handle />
      <NotificationPreview
        title="🎅 Le tirage Secret Santa est fait !"
        body="Découvrez à qui vous allez faire un cadeau."
      />

      {variant === 'enable' ? (
        <>
          <Title id="push-prompt-title">Ne ratez plus aucune surprise</Title>
          <Description variant="body2">
            Activez les notifications pour être prévenu directement sur votre téléphone.
          </Description>
          <Points>
            {POINTS.map(point => (
              <Point key={point.text}>
                <PointIcon>{point.icon}</PointIcon>
                {point.text}
              </Point>
            ))}
          </Points>
          <Actions>
            <PrimaryButton
              variant="contained"
              size="large"
              fullWidth
              startIcon={<NotificationsActiveIcon />}
              loading={busy}
              loadingPosition="start"
              onClick={() => void handleEnable()}
            >
              Activer les notifications
            </PrimaryButton>
            <Button color="secondary" size="large" fullWidth onClick={snooze} disabled={busy}>
              Plus tard
            </Button>
          </Actions>
          <Footnote variant="caption">Vous choisissez quoi recevoir, et comment, depuis votre profil.</Footnote>
        </>
      ) : (
        <>
          <Title id="push-prompt-title">Les notifications sur votre iPhone</Title>
          <Description variant="body2">
            Sur iPhone, elles arrivent par l'application ajoutée à l'écran d'accueil. Ça prend 10 secondes :
          </Description>
          <Points>
            <Point>
              <StepNumber>1</StepNumber>
              <span>
                Touchez
                <InlineIcon>
                  <IosShareIcon />
                </InlineIcon>
                <strong>Partager</strong> dans Safari
              </span>
            </Point>
            <Point>
              <StepNumber>2</StepNumber>
              <span>
                Choisissez
                <InlineIcon>
                  <AddBoxOutlinedIcon />
                </InlineIcon>
                <strong>Sur l'écran d'accueil</strong>
              </span>
            </Point>
            <Point>
              <StepNumber>3</StepNumber>
              <span>Ouvrez Wishlist depuis l'écran d'accueil et activez les notifications</span>
            </Point>
          </Points>
          <Actions>
            <PrimaryButton variant="contained" size="large" fullWidth onClick={snooze}>
              J'ai compris
            </PrimaryButton>
          </Actions>
        </>
      )}
    </Sheet>
  );
};
