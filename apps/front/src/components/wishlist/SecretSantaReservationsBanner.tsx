import { alpha, Box, Stack, styled, Typography } from '@mui/material';

import { Genie } from '../common/Genie';

const Banner = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  borderRadius: 16,
  padding: theme.spacing(2, 2.5),
  marginBottom: theme.spacing(3),
  background: `linear-gradient(135deg, ${theme.palette.grey[50]} 0%, ${alpha(theme.palette.error.main, 0.07)} 100%)`,
  border: `1px solid ${theme.palette.divider}`,
}));

const Title = styled(Typography)({
  fontWeight: 700,
  fontSize: '1rem',
  lineHeight: 1.3,
});

const Description = styled(Typography)(({ theme }) => ({
  color: theme.palette.text.secondary,
  fontSize: '0.85rem',
  lineHeight: 1.5,
}));

const LongText = styled('span')(({ theme }) => ({
  [theme.breakpoints.down('sm')]: { display: 'none' },
}));

/** The long text takes six lines on a phone: one short sentence there. */
const ShortText = styled('span')(({ theme }) => ({
  [theme.breakpoints.up('sm')]: { display: 'none' },
}));

/**
 * Shown above the items of a list when some of its reservers are anonymous: the owner takes part in a started
 * Secret Santa of one of the list's events.
 */
export const SecretSantaReservationsBanner = () => (
  <Banner role="note">
    <Genie variant="shh" size={64} />
    <Stack sx={{ gap: 0.5, minWidth: 0 }}>
      <Title>Secret Santa en cours : réservations anonymes</Title>
      <Description>
        <LongText>
          Pour ne pas dévoiler qui a tiré qui, les participants du tirage qui réservent sur cette liste restent
          anonymes. Vous voyez toujours ce qui est réservé, ainsi que vos propres réservations.
        </LongText>
        <ShortText>Les participants du tirage qui réservent ici restent anonymes.</ShortText>
      </Description>
    </Stack>
  </Banner>
);
