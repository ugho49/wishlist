import { alpha, Box, keyframes, styled, Typography } from '@mui/material';

import { brandColors } from '../../theme';

const slideIn = keyframes`
  from { opacity: 0; transform: translateY(-14px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

const LockScreen = styled('div')(({ theme }) => ({
  position: 'relative',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: theme.spacing(1.75, 2, 2.5),
  borderRadius: 22,
  color: theme.palette.common.white,
  background: `radial-gradient(120% 90% at 85% 0%, ${alpha(brandColors.mist, 0.55)} 0%, transparent 55%), linear-gradient(160deg, #2f6a93 0%, ${brandColors.navy} 55%, #173a55 100%)`,
}));

const Clock = styled(Typography)({
  fontFamily: '"Fredoka", "Inter", sans-serif',
  fontWeight: 500,
  fontSize: '2.1rem',
  lineHeight: 1,
  letterSpacing: '0.02em',
});

const Day = styled(Typography)({
  marginTop: 2,
  marginBottom: 12,
  fontSize: '0.75rem',
  fontWeight: 500,
  opacity: 0.85,
});

const Stack = styled('div')({
  position: 'relative',
  width: '100%',
  maxWidth: 360,
});

const NotificationCard = styled('div')(({ theme }) => ({
  position: 'relative',
  zIndex: 1,
  display: 'flex',
  gap: theme.spacing(1.25),
  padding: theme.spacing(1.25, 1.5),
  borderRadius: 16,
  color: theme.palette.text.primary,
  backgroundColor: alpha(theme.palette.common.white, 0.92),
  boxShadow: `0 8px 24px ${alpha('#0b2233', 0.28)}`,
  backdropFilter: 'blur(10px)',
  animation: `${slideIn} 520ms cubic-bezier(0.2, 0.8, 0.2, 1) 180ms both`,
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
}));

const PeekingCard = styled('div')({
  position: 'absolute',
  left: '6%',
  right: '6%',
  bottom: -8,
  height: 24,
  borderRadius: 14,
  backgroundColor: 'rgba(255, 255, 255, 0.45)',
});

const AppIcon = styled('img')({
  flexShrink: 0,
  width: 34,
  height: 34,
  padding: 4,
  borderRadius: 9,
  backgroundColor: '#ffffff',
  boxShadow: `0 1px 3px ${alpha('#0b2233', 0.2)}`,
});

const Content = styled(Box)({
  flex: 1,
  minWidth: 0,
});

const Header = styled('div')(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: '0.7rem',
  fontWeight: 600,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: theme.palette.text.secondary,
}));

const Title = styled(Typography)({
  marginTop: 1,
  fontSize: '0.85rem',
  fontWeight: 600,
  lineHeight: 1.3,
});

const Body = styled(Typography)(({ theme }) => ({
  fontSize: '0.8rem',
  lineHeight: 1.35,
  color: theme.palette.text.secondary,
}));

type NotificationPreviewProps = {
  title: string;
  body: string;
};

/** A phone lock screen showing a Wishlist notification: what the user is about to turn on. */
export const NotificationPreview = ({ title, body }: NotificationPreviewProps) => (
  <LockScreen aria-hidden>
    <Clock>09:41</Clock>
    <Day>jeudi 24 décembre</Day>
    <Stack>
      <NotificationCard>
        <AppIcon src="/icon_192x192.png" alt="" />
        <Content>
          <Header>
            <span>Wishlist</span>
            <span>maintenant</span>
          </Header>
          <Title>{title}</Title>
          <Body>{body}</Body>
        </Content>
      </NotificationCard>
      <PeekingCard />
    </Stack>
  </LockScreen>
);
