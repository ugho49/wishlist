import type { ReactNode } from 'react';

import CakeIcon from '@mui/icons-material/Cake';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import ForestIcon from '@mui/icons-material/Forest';
import GroupIcon from '@mui/icons-material/Group';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';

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

export const includesPush = (channel: NotificationChannel): boolean =>
  channel === NotificationChannel.Push || channel === NotificationChannel.EmailAndPush;
