import type { RootState } from '../../core/store';
import type { WishlistListItem } from './wishlist.types';

import LinkIcon from '@mui/icons-material/Link';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PublicIcon from '@mui/icons-material/Public';
import { styled, Typography } from '@mui/material';
import { useNavigate } from '@tanstack/react-router';
import clsx from 'clsx';
import { DateTime } from 'luxon';
import { useSelector } from 'react-redux';

import { WishlistMode, WishlistOccasion } from '../../gql';
import { getAvatarUrl } from '../../utils/wishlist.utils';
import { Card } from '../common/Card';
import { EventIcon } from '../event/EventIcon';
import { OCCASIONS } from './public/wishlist-occasion';
import { WishlistAvatar } from './WishlistAvatar';

export type WishlistCardWithEventsProps = {
  wishlist: WishlistListItem;
};

const WishlistCardContent = styled(Card)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100px',
  height: '100%',
  border: `1px solid ${theme.palette.divider}`,
  padding: 16,
  '&:hover': {
    borderColor: theme.palette.primary.main,
  },
  '&.disabled': {
    backgroundColor: theme.palette.grey[50],
    borderColor: theme.palette.grey[200],
    color: theme.palette.text.disabled,
    filter: 'grayscale(100%)',
    '&:hover': {
      borderColor: theme.palette.grey[300],
    },
    '& .wishlist-title': {
      color: theme.palette.text.disabled,
      textDecoration: 'line-through',
    },
    '& .wishlist-icon': {
      opacity: 0.4,
      filter: 'grayscale(100%)',
    },
    '& .wishlist-events': {
      color: theme.palette.text.disabled,
      borderTopColor: theme.palette.grey[200],
      '& .MuiChip-root': {
        backgroundColor: theme.palette.grey[100],
        color: theme.palette.text.disabled,
        '& .MuiSvgIcon-root': {
          color: theme.palette.text.disabled,
        },
      },
    },
  },
}));

const WishlistHeader = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '12px',
  marginBottom: '16px',
});

const WishlistTitleContainer = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  flex: 1,
  minWidth: 0,
});

const WishlistTitle = styled('div')(({ theme }) => ({
  color: theme.palette.primary.main,
  fontFamily: theme.typography.h1.fontFamily,
  fontWeight: 600,
  fontSize: '1.125rem',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  textAlign: 'center',
  maxWidth: '100%',
}));

const PublicIndicator = styled(PublicIcon)(({ theme }) => ({
  fontSize: '14px',
  color: theme.palette.text.secondary,
  marginLeft: '6px',
  opacity: 0.7,
}));

const WishlistEvents = styled('div')(({ theme }) => ({
  marginTop: 'auto',
  paddingTop: '12px',
  borderTop: `1px solid ${theme.palette.divider}`,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
}));

const EventItem = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: '0.8rem',
  color: theme.palette.text.secondary,
  flexShrink: 0,
}));

const EventName = styled(Typography)(({ theme }) => ({
  fontSize: '0.8rem',
  color: theme.palette.text.secondary,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  maxWidth: '380px',
  [theme.breakpoints.down('lg')]: {
    maxWidth: '500px',
  },
  [theme.breakpoints.down('sm')]: {
    maxWidth: '260px',
  },
}));

const MoreEventsIndicator = styled('span')(({ theme }) => ({
  fontSize: '0.75rem',
  color: theme.palette.text.disabled,
  fontStyle: 'italic',
  whiteSpace: 'nowrap',
  textAlign: 'center',
}));

const withoutEventLabel = ({ isPublic, occasion }: WishlistListItem) => {
  if (!isPublic) return 'Visible par vous seul';
  return occasion && occasion !== WishlistOccasion.Other
    ? `${OCCASIONS[occasion].label}, partagée par un lien`
    : 'Partagée par un lien';
};

export const WishlistCardWithEvents = ({ wishlist }: WishlistCardWithEventsProps) => {
  const userProfile = useSelector((state: RootState) => state.userProfile);
  const navigate = useNavigate();
  const past =
    wishlist.events.length > 0 &&
    wishlist.events.filter(e => DateTime.fromISO(e.eventDate) < DateTime.now().minus({ days: 1 })).length ===
      wishlist.events.length;

  const isShared = wishlist.mode === WishlistMode.Shared;
  const maxEventsToShow = 1;
  const eventsToShow = wishlist.events
    .toSorted((a, b) => DateTime.fromISO(a.eventDate).toMillis() - DateTime.fromISO(b.eventDate).toMillis())
    .slice(0, maxEventsToShow);
  const remainingEventsCount = wishlist.events.length - maxEventsToShow;

  return (
    <WishlistCardContent
      onClick={() => navigate({ to: '/wishlists/$wishlistId', params: { wishlistId: wishlist.id } })}
      className={clsx(past && 'disabled', 'animated fadeIn fast')}
      hoverable
    >
      <WishlistHeader>
        <WishlistAvatar
          className="wishlist-icon"
          sx={{ width: '32px', height: '32px', border: 'none' }}
          iconSize="small"
          src={getAvatarUrl({ wishlist, ownerPictureUrl: userProfile.pictureUrl })}
        />
        <WishlistTitleContainer>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <WishlistTitle className="wishlist-title">{wishlist.title}</WishlistTitle>
            {isShared && <PublicIndicator className="wishlist-icon" />}
          </div>
        </WishlistTitleContainer>
      </WishlistHeader>

      <WishlistEvents>
        {eventsToShow.map(event => (
          <EventItem key={event.id}>
            <EventIcon icon={event.icon ?? undefined} size="small" />
            <EventName>{event.title}</EventName>
          </EventItem>
        ))}
        {wishlist.events.length === 0 && (
          <EventItem>
            {wishlist.isPublic ? <LinkIcon fontSize="small" /> : <LockOutlinedIcon fontSize="small" />}
            <EventName>{withoutEventLabel(wishlist)}</EventName>
          </EventItem>
        )}
        {remainingEventsCount > 0 && (
          <MoreEventsIndicator>
            et {remainingEventsCount} autre{remainingEventsCount > 1 ? 's' : ''} événement
            {remainingEventsCount > 1 ? 's' : ''}
          </MoreEventsIndicator>
        )}
      </WishlistEvents>
    </WishlistCardContent>
  );
};
