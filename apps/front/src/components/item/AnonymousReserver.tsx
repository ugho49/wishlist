import type { AvatarProps } from '@mui/material';

import { Avatar, alpha, styled, Typography } from '@mui/material';

import genieSanta from '../../assets/mascot/genie-santa.webp';
import { ANONYMOUS_RESERVER_LABEL } from './anonymous-reserver-label';

const AnonymousAvatarStyled = styled(Avatar)(({ theme }) => ({
  backgroundColor: alpha(theme.palette.error.main, 0.08),
  '& img': {
    // Zoom on the hat and the face of the genie
    objectFit: 'cover',
    objectPosition: '50% 8%',
    transform: 'scale(1.35) translateY(8%)',
  },
}));

/** Avatar of an anonymous reserver: the genie in a Santa hat. */
export const AnonymousReserverAvatar = (props: Omit<AvatarProps, 'src' | 'children'>) => (
  <AnonymousAvatarStyled src={genieSanta} alt={ANONYMOUS_RESERVER_LABEL} {...props} />
);

const HintStyled = styled(Typography)(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: theme.spacing(1.25),
  marginTop: theme.spacing(1.5),
  padding: theme.spacing(1.25, 1.5),
  borderRadius: theme.spacing(1.5),
  backgroundColor: alpha(theme.palette.primary.main, 0.06),
  color: theme.palette.text.secondary,
  fontSize: '0.8125rem',
  lineHeight: 1.45,
  '& .MuiAvatar-root': {
    width: 28,
    height: 28,
    flexShrink: 0,
  },
}));

/** Why some reservers are anonymous, under a list of reservers. */
export const AnonymousReservationsHint = () => (
  <HintStyled>
    <AnonymousReserverAvatar />
    <span>
      Le Secret Santa est lancé : pour ne pas dévoiler qui a tiré qui, les participants du tirage qui réservent sur
      cette liste restent anonymes.
    </span>
  </HintStyled>
);
