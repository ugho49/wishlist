import type { ReactElement, ReactNode } from 'react';

import CakeIcon from '@mui/icons-material/Cake';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import ForestIcon from '@mui/icons-material/Forest';
import GroupIcon from '@mui/icons-material/Group';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import NotificationsOffOutlinedIcon from '@mui/icons-material/NotificationsOffOutlined';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import { styled } from '@mui/material';

import { NotificationChannel, NotificationType } from '../../gql';

type NotificationCopy = {
  icon: ReactNode;
  title: string;
  description: string;
};

export const NOTIFICATION_COPY: Record<NotificationType, NotificationCopy> = {
  [NotificationType.AddedToEvent]: {
    icon: <EventAvailableIcon fontSize="small" />,
    title: 'Invitation à un événement',
    description: 'Quand on vous ajoute à un événement.',
  },
  [NotificationType.WishlistReminder]: {
    icon: <PlaylistAddCheckIcon fontSize="small" />,
    title: 'Rappel pour votre liste',
    description: 'Quand un organisateur vous demande de compléter votre liste.',
  },
  [NotificationType.NewItems]: {
    icon: <CardGiftcardIcon fontSize="small" />,
    title: 'Nouveaux souhaits',
    description: 'Un récapitulatif quotidien des souhaits ajoutés par vos proches.',
  },
  [NotificationType.AddedAsCoOwner]: {
    icon: <GroupIcon fontSize="small" />,
    title: "Co-gestion d'une liste",
    description: "Quand on vous ajoute comme co-propriétaire d'une liste.",
  },
  [NotificationType.SecretSanta]: {
    icon: <ForestIcon fontSize="small" />,
    title: 'Secret Santa',
    description: 'Le résultat du tirage, ou son annulation.',
  },
  [NotificationType.BirthdayReminder]: {
    icon: <CakeIcon fontSize="small" />,
    title: "Rappel d'anniversaire",
    description: '30 jours avant, pour créer votre événement et votre liste.',
  },
};

type ChannelCopy = {
  label: string;
  icon: ReactElement;
};

const EmailAndPushIcon = styled('span')({
  display: 'inline-flex',
  '& svg + svg': {
    marginLeft: -3,
  },
});

/** The channels in the order the settings show them. */
export const NOTIFICATION_CHANNELS: readonly NotificationChannel[] = [
  NotificationChannel.Email,
  NotificationChannel.EmailAndPush,
  NotificationChannel.Push,
  NotificationChannel.None,
];

export const CHANNEL_COPY: Record<NotificationChannel, ChannelCopy> = {
  [NotificationChannel.Email]: { label: 'E-mail', icon: <MailOutlineIcon /> },
  [NotificationChannel.EmailAndPush]: {
    label: 'E-mail + push',
    icon: (
      <EmailAndPushIcon>
        <MailOutlineIcon />
        <NotificationsNoneIcon />
      </EmailAndPushIcon>
    ),
  },
  [NotificationChannel.Push]: { label: 'Push', icon: <NotificationsNoneIcon /> },
  [NotificationChannel.None]: { label: 'Aucune', icon: <NotificationsOffOutlinedIcon /> },
};

export const includesPush = (channel: NotificationChannel): boolean =>
  channel === NotificationChannel.Push || channel === NotificationChannel.EmailAndPush;
